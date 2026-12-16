const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const env = require('./config/env');
const { query } = require('./config/db');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/error');
const { UPLOAD_ROOT } = require('./utils/upload');

const app = express();
app.disable('x-powered-by');
// Photos are shown on the Next.js site (another port), so images may be read cross-origin.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// CORS: the listed origins are always allowed. In development any localhost / 127.0.0.1 port is allowed too,
// because opening the site as http://127.0.0.1:3000 or on port 3001 used to fail with "Failed to fetch".
const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;
app.use(cors({
  origin: (origin, cb) => cb(null, !origin || env.corsOrigins.includes(origin) || (env.nodeEnv !== 'production' && LOCAL.test(origin))),
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
}));

// Photo uploads carry the image inside JSON, so that one route gets a larger body limit.
app.use('/api/herder/animals/:id/photos', express.json({ limit: '9mb' }));
app.use('/api/auth/me/avatar', express.json({ limit: '9mb' }));
// A new product can carry up to 8 photos (each is shrunk in the browser first, max 6 MB each here).
app.use('/api/herder/products', express.json({ limit: '60mb' }));
app.use(express.json({ limit: '100kb' }));

// Uploaded photos (see utils/upload.js). Long cache: every file has a unique random name.
app.use('/uploads', express.static(UPLOAD_ROOT, { maxAge: '30d', immutable: true, fallthrough: false }));

app.get('/api/health', async (_req, res) => {
  try { await query('SELECT 1'); res.json({ ok: true }); } catch { res.status(503).json({ ok: false, error: 'Database is not reachable.' }); }
});
app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);
module.exports = app;
