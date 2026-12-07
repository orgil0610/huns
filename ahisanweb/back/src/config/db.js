const { Pool, types } = require('pg');

// DATE columns stay plain "YYYY-MM-DD" text. Without this, pg turns them into JS Dates at local midnight,
// and in Mongolia (UTC+8) "2026-11-03" was sent as "2026-11-02T16:00:00Z", so every date showed one day early.
types.setTypeParser(1082, (v) => v);
const env = require('./env');

const pool = new Pool({
  connectionString: env.databaseUrl,
  ssl: env.dbSsl ? { rejectUnauthorized: false } : false,
  max: 10,
});
pool.on('error', (err) => console.error('Unexpected PostgreSQL error', err.message));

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
