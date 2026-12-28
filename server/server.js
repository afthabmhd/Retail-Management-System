const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const express = require('express');
const cors = require('cors');
const db = require('./db');

const PORT = process.env.PORT || 3000;
const PRODUCTION = process.env.NODE_ENV === 'production';
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '').split(',').map(origin => origin.trim()).filter(Boolean);
const CLIENT = path.join(__dirname, '..', 'client', 'dist');

const app = express();
app.set('trust proxy', 'loopback'); // nginx runs on the same machine and passes on the visitor's address
app.disable('x-powered-by');

app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY' });
  if (PRODUCTION) {
    res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} - ${req.ip}`);
  }
  next();
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

/* ---------- API ---------- */

app.use('/api',
  cors({ origin: PRODUCTION && !ALLOWED_ORIGINS.includes('*') ? ALLOWED_ORIGINS : true }),
  express.json({ limit: '1mb' }),
  (req, res, next) => { req.body = req.body || {}; next(); },
  require('./routes/account'),
  require('./routes/inventory'),
  require('./routes/sales'),
  require('./routes/people'),
  require('./routes/reports'),
  (req, res) => res.status(404).json({ success: false, message: 'Not found' }),
);

/* ---------- The built client ---------- */

// Files in assets/ have a hash in their name, so browsers can keep them for good
app.use('/assets', express.static(path.join(CLIENT, 'assets'), { immutable: true, maxAge: '1y' }));
app.use(express.static(CLIENT));
app.get('*', (req, res) => res.sendFile(path.join(CLIENT, 'index.html'), e => { if (e && !res.headersSent) res.status(404).end(); }));

// Mostly badly formed JSON
app.use((e, req, res, next) => {
  if (res.headersSent) return next(e);
  const status = e.status || 500;
  if (status === 500) console.error(e);
  return res.status(status).json({ success: false, message: status === 500 ? 'Internal server error' : 'Bad request' });
});

/* ---------- Start and stop ---------- */

async function start() {
  await db.init();
  const server = app.listen(PORT, () => console.log(`Sales Dash is listening on port ${PORT}`));

  const stop = () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}

start().catch(e => {
  console.error('Failed to start:', e);
  process.exit(1);
});
