const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const redis = require('./config/redis');
const authRoutes = require('./routes/auth.routes');
const readingsRoutes = require('./routes/readings.routes');
const reportsRoutes = require('./routes/reports.routes');
const errorHandler = require('./middleware/errorHandler');
const AppError = require('./utils/AppError');

const app = express();

app.use(cors({ origin: env.CLIENT_URL }));
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.get('/api/health/redis', async (req, res) => {
  if (!redis) {
    return res.status(503).json({ status: 'not_configured' });
  }

  try {
    await redis.ping();
    return res.status(200).json({ status: 'ok' });
  } catch {
    return res.status(503).json({ status: 'unavailable' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/readings', readingsRoutes);
app.use('/api/reports', reportsRoutes);

app.use((req, res, next) => {
  next(new AppError('Route not found.', 404));
});

app.use(errorHandler);

module.exports = app;

