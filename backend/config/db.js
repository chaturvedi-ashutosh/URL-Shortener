const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log(`[MongoDB] Connected: ${mongoose.connection.host}`);
  } catch (err) {
    console.error('[MongoDB] Connection failed:', err.message);
    // Fail fast — no point running an API that can't reach its DB
    process.exit(1);
  }
};

module.exports = connectDB;
