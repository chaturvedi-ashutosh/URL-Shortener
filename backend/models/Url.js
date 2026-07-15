const mongoose = require('mongoose');

// Each visit to a short link gets logged as a subdocument.
// Embedding is a deliberate choice here (see README) — click events are
// always read/written in the context of a single URL, so we avoid a join.
const clickSchema = new mongoose.Schema(
  {
    timestamp: { type: Date, default: Date.now },
    device: { type: String, default: 'unknown' }, // 'mobile' | 'desktop' | 'tablet' | 'unknown'
    browser: { type: String, default: 'unknown' },
    ip: { type: String }, // stored only for basic abuse detection, not shown in analytics UI
  },
  { _id: false }
);

const urlSchema = new mongoose.Schema(
  {
    longUrl: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true, // enforced at DB level to guarantee no collisions survive a race condition
      index: true,
    },
    isCustomSlug: {
      type: Boolean,
      default: false,
    },
    expiresAt: {
      type: Date,
      default: null, // null = never expires
      index: { expireAfterSeconds: 0 }, // MongoDB TTL index: auto-deletes expired docs
    },
    clicks: {
      type: [clickSchema],
      default: [],
    },
    clickCount: {
      type: Number,
      default: 0, // denormalized counter so we don't need clicks.length on every read
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Url', urlSchema);
