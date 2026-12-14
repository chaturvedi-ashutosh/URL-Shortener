const mongoose = require('mongoose');

const dailyClickSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  linkId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  day: { type: String, required: true },
  device: { type: String, required: true },
  count: { type: Number, required: true },
  expiresAt: { type: Date, index: { expireAfterSeconds: 0 } },
}, { versionKey: false });

module.exports = mongoose.model('DailyClick', dailyClickSchema);
