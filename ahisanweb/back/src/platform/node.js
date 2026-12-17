// Laptop or ordinary server: one shared connection pool, photos in back/uploads/, counters in memory.
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const env = require('../config/env');

env.need('DATABASE_URL');

const UPLOAD_ROOT = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads'));

const pool = new Pool({
  connectionString: env.databaseUrl,
  ssl: env.dbSsl ? { rejectUnauthorized: true } : false,
  max: 10,
});
pool.on('error', (err) => console.error('Unexpected PostgreSQL error', err.message));

const fileFor = (key) => {
  const file = path.normalize(path.join(UPLOAD_ROOT, key));
  if (!file.startsWith(UPLOAD_ROOT + path.sep)) throw new Error('Photo key leaves the uploads folder');
  return file;
};

const storage = {
  async put(key, bytes) {
    const file = fileFor(key);
    await fs.promises.mkdir(path.dirname(file), { recursive: true });
    await fs.promises.writeFile(file, bytes);
  },
  async remove(key) { await fs.promises.rm(fileFor(key), { force: true }); },
};

const removeFolder = (folder) => fs.promises.rm(fileFor(folder), { recursive: true, force: true }); // seed script

const visitor = (req) => req.ip;

const hits = new Map(); // "name:who" -> { count, resetAt }
function rateLimit({ name, key: who, windowMs, max }) {
  const now = Date.now(), key = `${name}:${who}`;
  if (hits.size > 10000) for (const [k, h] of hits) if (h.resetAt <= now) hits.delete(k);
  let hit = hits.get(key);
  if (!hit || hit.resetAt <= now) hits.set(key, hit = { count: 0, resetAt: now + windowMs });
  hit.count += 1;
  return hit.count <= max;
}

module.exports = { pool: () => pool, storage, visitor, rateLimit, servesUploads: true, UPLOAD_ROOT, removeFolder };
