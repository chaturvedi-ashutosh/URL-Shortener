const { redisClient } = require('../config/redis');

const CACHE_TTL_MS = 60 * 60 * 1000;
const CACHE_PREFIX = 'short-url:';

async function getCachedLink(slug) {
  if (!redisClient.isReady) return null;

  try {
    const value = await redisClient.get(CACHE_PREFIX + slug);
    if (!value) return null;

    const link = JSON.parse(value);
    if (typeof link?.id !== 'string' || typeof link.longUrl !== 'string') return null;
    if (link.expiresAt !== null && !(link.expiresAt > Date.now())) return null;
    return link;
  } catch (error) {
    console.warn('[Cache] Could not read redirect:', error.message);
    return null;
  }
}

async function cacheLink(slug, link) {
  if (!redisClient.isReady) return;

  const now = Date.now();
  const deadline = Math.min(now + CACHE_TTL_MS, link.expiresAt ?? Infinity);
  if (deadline <= now) return;

  try {
    await redisClient.set(CACHE_PREFIX + slug, JSON.stringify(link), { PXAT: deadline });
  } catch (error) {
    console.warn('[Cache] Could not store redirect:', error.message);
  }
}

module.exports = { getCachedLink, cacheLink };
