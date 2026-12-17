const { types } = require('pg');
const { platform } = require('../platform');

// DATE columns stay plain "YYYY-MM-DD" text. Without this, pg turns them into JS Dates at local midnight,
// and in Mongolia (UTC+8) "2026-11-03" was sent as "2026-11-02T16:00:00Z", so every date showed one day early.
types.setTypeParser(1082, (v) => v);

// The migrate and seed scripts use the pool directly.
const pool = { connect: () => platform().pool().connect(), query: (...args) => platform().pool().query(...args), end: () => platform().pool().end() };

// All values go through $1, $2 ... placeholders, never string concatenation.
const query = (text, params) => pool.query(text, params);

// Run fn(client) inside one transaction: commit on success, roll back on any error.
async function tx(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { pool, query, tx };
