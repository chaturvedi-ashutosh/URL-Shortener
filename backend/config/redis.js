const { createClient } = require('redis');

// One shared client for both caching (slug -> longUrl) and rate limiting.
// In a bigger system you might split these onto separate Redis instances/DBs,
// but for this project a single client with different key prefixes is enough.
const redisClient = createClient({
  url: process.env.REDIS_URL,
  disableOfflineQueue: true,
});

redisClient.on('error', (err) => console.error('[Redis] Client error:', err));
redisClient.on('connect', () => console.log('[Redis] Connected'));

const connectRedis = async () => {
  await redisClient.connect();
};

module.exports = { redisClient, connectRedis };
