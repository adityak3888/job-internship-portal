require('dotenv').config({ quiet: true });
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { AppError, notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();
const isProduction = process.env.NODE_ENV === 'production';
const origins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((o) => o.trim());

app.disable('x-powered-by');
// Behind one reverse proxy in production, so rate limiting sees the real client IP.
if (isProduction) app.set('trust proxy', 1);
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer' });
  next();
});
app.use('/api', cors({ origin: origins }));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/jobs', require('./routes/jobRoutes'));
app.use('/api/applications', require('./routes/applicationRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api', notFound);

// In production, serve the built React app from the same server.
const dist = path.join(__dirname, '..', 'client', 'dist');
if (isProduction && fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next(new AppError(404, 'Not found'));
    return res.sendFile(path.join(dist, 'index.html'));
  });
}

app.use(notFound);
app.use(errorHandler);

const start = async () => {
  for (const key of ['MONGO_URI', 'JWT_SECRET']) {
    if (!process.env[key]) throw new Error(`Missing ${key}. Copy server/.env.example to server/.env`);
  }
  if (isProduction && (process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET.startsWith('replace_'))) {
    throw new Error('Set JWT_SECRET to a random value of at least 32 characters');
  }
  await connectDB();
  const port = process.env.PORT || 5000;
  app.listen(port, (err) => {
    if (err) throw err;
    console.log(`API listening on http://localhost:${port}`);
  });
};

if (require.main === module) {
  start().catch((err) => {
    console.error(`Startup failed: ${err.message}`);
    process.exit(1);
  });
}

module.exports = app;
