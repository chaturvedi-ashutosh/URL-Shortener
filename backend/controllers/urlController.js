const UAParser = require('ua-parser-js');
const Url = require('../models/Url');
const generateSlug = require('../utils/generateSlug');
const { redisClient } = require('../config/redis');

const CACHE_TTL_SECONDS = 3600; // cached slug->longUrl mappings expire after 1 hour
const CACHE_PREFIX = 'url:';

const isValidUrl = (str) => {
  try {
    const parsed = new URL(str);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

/**
 * POST /api/shorten
 * Creates a new short URL. Supports an optional custom slug and expiry.
 */
const createShortUrl = async (req, res) => {
  const { longUrl, customSlug, expiresInDays } = req.body;

  if (!longUrl || !isValidUrl(longUrl)) {
    return res.status(400).json({ error: 'A valid longUrl (http/https) is required.' });
  }

  let slug;
  let isCustomSlug = false;

  if (customSlug) {
    // Custom slugs must be unique — check up front so we can return a clean 409
    // instead of letting the DB throw a duplicate-key error.
    const existing = await Url.findOne({ slug: customSlug });
    if (existing) {
      return res.status(409).json({ error: `Slug "${customSlug}" is already taken.` });
    }
    slug = customSlug;
    isCustomSlug = true;
  } else {
    // Collision handling: nanoid collisions are astronomically rare, but
    // "rare" isn't "never" — retry a few times before giving up.
    let attempts = 0;
    do {
      slug = generateSlug();
      const clash = await Url.findOne({ slug });
      if (!clash) break;
      attempts += 1;
    } while (attempts < 5);

    if (attempts === 5) {
      return res.status(500).json({ error: 'Could not generate a unique slug, please retry.' });
    }
  }

  const expiresAt = expiresInDays
    ? new Date(Date.now() + Number(expiresInDays) * 24 * 60 * 60 * 1000)
    : null;

  const url = await Url.create({ longUrl, slug, isCustomSlug, expiresAt });

  // Warm the cache immediately so the very first redirect is also a cache hit.
  await redisClient.setEx(`${CACHE_PREFIX}${slug}`, CACHE_TTL_SECONDS, longUrl);

  return res.status(201).json({
    shortUrl: `${process.env.BASE_URL}/${slug}`,
    slug,
    longUrl,
    expiresAt,
  });
};

/**
 * GET /:slug
 * Redirects to the original URL and logs a click event.
 *
 * Cache strategy: cache-aside (lazy loading).
 *  1. Check Redis first.
 *  2. On a miss, read Mongo, then populate Redis for next time.
 *  3. Either way, respond fast — click logging happens *after* the redirect
 *     is sent, so analytics never adds latency to the user's request.
 */
const redirectToLongUrl = async (req, res) => {
  const { slug } = req.params;
  const cacheKey = `${CACHE_PREFIX}${slug}`;

  let longUrl = await redisClient.get(cacheKey);
  let urlDoc = null;

  if (longUrl) {
    // Cache hit — skip Mongo entirely for the redirect itself.
    res.redirect(302, longUrl);
  } else {
    // Cache miss — fall back to Mongo.
    urlDoc = await Url.findOne({ slug });

    if (!urlDoc) {
      return res.status(404).json({ error: 'Short URL not found.' });
    }
    if (urlDoc.expiresAt && urlDoc.expiresAt < new Date()) {
      return res.status(410).json({ error: 'This link has expired.' });
    }

    longUrl = urlDoc.longUrl;
    res.redirect(302, longUrl);
    await redisClient.setEx(cacheKey, CACHE_TTL_SECONDS, longUrl);
  }

  // Fire-and-forget analytics write — response has already been sent above,
  // so a slow DB write here never blocks the user's redirect.
  logClick(slug, req).catch((err) => console.error('[Analytics] Failed to log click:', err));
};

const logClick = async (slug, req) => {
  const parser = new UAParser(req.headers['user-agent']);
  const deviceType = parser.getDevice().type || 'desktop'; // ua-parser leaves this undefined for desktop

  await Url.updateOne(
    { slug },
    {
      $push: { clicks: { device: deviceType, browser: parser.getBrowser().name || 'unknown', ip: req.ip } },
      $inc: { clickCount: 1 },
    }
  );
};

/**
 * GET /api/analytics/:slug
 * Returns aggregated stats for a single short URL.
 */
const getAnalytics = async (req, res) => {
  const { slug } = req.params;
  const urlDoc = await Url.findOne({ slug });

  if (!urlDoc) {
    return res.status(404).json({ error: 'Short URL not found.' });
  }

  // Aggregate device breakdown and a daily click timeline in application code.
  // For a bigger dataset you'd push this into a Mongo aggregation pipeline
  // instead of pulling every click document into Node — worth mentioning
  // as the next optimization step in an interview.
  const deviceBreakdown = {};
  const clicksByDay = {};

  for (const click of urlDoc.clicks) {
    deviceBreakdown[click.device] = (deviceBreakdown[click.device] || 0) + 1;
    const day = click.timestamp.toISOString().split('T')[0];
    clicksByDay[day] = (clicksByDay[day] || 0) + 1;
  }

  return res.json({
    slug: urlDoc.slug,
    longUrl: urlDoc.longUrl,
    totalClicks: urlDoc.clickCount,
    createdAt: urlDoc.createdAt,
    expiresAt: urlDoc.expiresAt,
    deviceBreakdown,
    clicksByDay,
  });
};

/**
 * GET /api/urls
 * Lists all short URLs (for the dashboard). No auth in this version —
 * see README for how you'd scope this per-user with real accounts.
 */
const listUrls = async (req, res) => {
  const urls = await Url.find({}, { clicks: 0 }) // exclude raw click log, dashboard only needs the count
    .sort({ createdAt: -1 })
    .limit(100);

  return res.json(urls);
};

module.exports = { createShortUrl, redirectToLongUrl, getAnalytics, listUrls };
