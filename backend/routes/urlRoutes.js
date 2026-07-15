const express = require('express');
const rateLimiter = require('../middleware/rateLimiter');
const {
  createShortUrl,
  redirectToLongUrl,
  getAnalytics,
  listUrls,
} = require('../controllers/urlController');

const router = express.Router();

// Stricter limit on creation (prevents someone scripting thousands of slugs)
router.post('/api/shorten', rateLimiter({ maxRequests: 10, windowSeconds: 60 }), createShortUrl);

router.get('/api/urls', listUrls);
router.get('/api/analytics/:slug', getAnalytics);

// Looser limit on the redirect itself, but still protected against abuse/bots
router.get('/:slug', rateLimiter({ maxRequests: 100, windowSeconds: 60 }), redirectToLongUrl);

module.exports = router;
