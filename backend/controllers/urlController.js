const UAParser = require('ua-parser-js');
const DailyClick = require('../models/DailyClick');
const Url = require('../models/Url');
const generateSlug = require('../utils/generateSlug');
const { getCachedLink, cacheLink } = require('../utils/redirectCache');

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_GENERATION_ATTEMPTS = 5;
const MAX_ALIAS_LENGTH = 128;
const ALIAS_ERROR = 'Use an alias of 1–128 characters without slashes, control characters, or surrounding spaces. The aliases health, . and .. are reserved.';

function parseDestination(value) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

function encodeAlias(alias) {
  if (typeof alias !== 'string' || alias.length > MAX_ALIAS_LENGTH || alias.trim() !== alias) return null;
  if (/[/\\\p{Cc}]/u.test(alias) || ['health', '.', '..'].includes(alias.toLowerCase())) return null;
  try {
    return encodeURIComponent(alias);
  } catch {
    return null;
  }
}

function parseExpiration(value) {
  if (value == null || value === '') return null;
  if (typeof value !== 'string' && typeof value !== 'number') return undefined;
  const days = Number(value);
  if (!Number.isSafeInteger(days) || days < 1) return undefined;
  const expiresAt = new Date(Date.now() + days * DAY_MS);
  return Number.isFinite(expiresAt.getTime()) ? expiresAt : undefined;
}

function redirectData(url) {
  return { id: url._id.toString(), longUrl: url.longUrl, expiresAt: url.expiresAt?.getTime() ?? null };
}

// The unique index decides which request wins a simultaneous alias collision.
async function createShortUrl(req, res) {
  const { longUrl, customSlug, expiresInDays } = req.body ?? {};
  const destination = parseDestination(longUrl);
  if (!destination) return res.status(400).json({ error: 'Enter a valid HTTP or HTTPS destination URL.' });

  const isCustomSlug = customSlug != null && customSlug !== '';
  const encodedAlias = isCustomSlug ? encodeAlias(customSlug) : null;
  if (isCustomSlug && !encodedAlias) return res.status(400).json({ error: ALIAS_ERROR });

  const expiresAt = parseExpiration(expiresInDays);
  if (expiresAt === undefined) {
    return res.status(400).json({ error: 'Enter a positive whole number of days that produces a valid expiration date.' });
  }

  const baseUrl = (process.env.BASE_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/+$/, '');
  const attempts = isCustomSlug ? 1 : MAX_GENERATION_ATTEMPTS;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const slug = isCustomSlug ? customSlug : generateSlug();
    let url;
    try {
      url = await Url.create({ longUrl: destination, slug, isCustomSlug, expiresAt });
    } catch (error) {
      if (error.code !== 11000 || !error.keyPattern?.slug) throw error;
      if (isCustomSlug) return res.status(409).json({ error: `Slug "${slug}" is already taken.` });
      continue;
    }

    void cacheLink(slug, redirectData(url));
    return res.status(201).json({
      shortUrl: `${baseUrl}/${encodedAlias ?? slug}`,
      slug,
      longUrl: url.longUrl,
      expiresAt: url.expiresAt,
    });
  }

  return res.status(500).json({ error: 'Could not generate a unique slug, please retry.' });
}

async function redirectToLongUrl(req, res) {
  const { slug } = req.params;
  const cached = await getCachedLink(slug);
  let link = cached;
  if (!link) {
    const url = await Url.findOne({ slug }, 'longUrl expiresAt').lean();
    if (!url) return res.status(404).json({ error: 'Short URL not found.' });
    link = redirectData(url);
  }

  const now = new Date();
  if (link.expiresAt !== null && link.expiresAt <= now.getTime()) {
    return res.status(410).json({ error: 'This link has expired.' });
  }

  res.redirect(302, link.longUrl);
  if (!cached) void cacheLink(slug, link);
  recordClick(link, now, req.headers['user-agent'])
    .catch((error) => console.error('[Analytics] Failed to record click:', error));
}

async function recordClick(link, timestamp, userAgent) {
  const day = timestamp.toISOString().split('T')[0];
  const device = new UAParser(userAgent).getDevice().type || 'desktop';
  await DailyClick.updateOne(
    { _id: `${link.id}:${day}:${device}` },
    {
      $setOnInsert: { linkId: link.id, day, device, expiresAt: link.expiresAt },
      $inc: { count: 1 },
    },
    { upsert: true }
  );
}

async function getAnalytics(req, res) {
  const { slug } = req.params;
  const url = await Url.findOne({ slug }, 'slug longUrl clickCount createdAt expiresAt clicks.device clicks.timestamp').lean();
  if (!url) return res.status(404).json({ error: 'Short URL not found.' });

  const dailyClicks = await DailyClick.find({ linkId: url._id }, 'day device count').lean();
  const deviceBreakdown = Object.create(null);
  const clicksByDay = Object.create(null);
  const addClicks = (day, device, count) => {
    deviceBreakdown[device] = (deviceBreakdown[device] ?? 0) + count;
    clicksByDay[day] = (clicksByDay[day] ?? 0) + count;
  };

  for (const click of url.clicks ?? []) {
    addClicks(click.timestamp.toISOString().split('T')[0], click.device ?? 'unknown', 1);
  }

  let totalClicks = url.clickCount ?? 0;
  for (const { day, device, count } of dailyClicks) {
    addClicks(day, device, count);
    totalClicks += count;
  }

  return res.json({
    slug: url.slug,
    longUrl: url.longUrl,
    totalClicks,
    createdAt: url.createdAt,
    expiresAt: url.expiresAt ?? null,
    deviceBreakdown,
    clicksByDay,
  });
}

async function listUrls(req, res) {
  const urls = await Url.find({}, { clicks: 0 }).sort({ createdAt: -1, _id: -1 }).limit(100).lean();
  if (urls.length === 0) return res.json(urls);

  const totals = await DailyClick.aggregate([
    { $match: { linkId: { $in: urls.map((url) => url._id) } } },
    { $group: { _id: '$linkId', count: { $sum: '$count' } } },
  ]);
  const totalsByLink = new Map(totals.map(({ _id, count }) => [_id.toString(), count]));
  return res.json(urls.map((url) => ({
    ...url,
    isCustomSlug: url.isCustomSlug ?? false,
    expiresAt: url.expiresAt ?? null,
    clickCount: (url.clickCount ?? 0) + (totalsByLink.get(url._id.toString()) ?? 0),
  })));
}

module.exports = { createShortUrl, redirectToLongUrl, getAnalytics, listUrls };
