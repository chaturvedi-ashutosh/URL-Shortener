require('dotenv').config();
require('express-async-errors'); // lets us throw/reject inside async route handlers
                                   // without wrapping every one in try/catch

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { connectRedis } = require('./config/redis');
const urlRoutes = require('./routes/urlRoutes');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.use('/', urlRoutes);

// Centralized error handler — catches anything thrown/rejected in routes
// (works because of express-async-errors above).
app.use((err, req, res, next) => {
  console.error('[Error]', err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();
  await connectRedis();
  app.listen(PORT, () => console.log(`[Server] Listening on port ${PORT}`));
};

start();
