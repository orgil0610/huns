// Applies src/db/migrations/*.sql in name order, once each, each in its own transaction.
// Usage: npm run migrate | npm run migrate:status
const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');

const dir = path.join(__dirname, 'migrations');

async function main() {
  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock(727001)');
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`);
    const done = new Set((await client.query('SELECT name FROM schema_migrations')).rows.map((r) => r.name));
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();

    if (process.argv.includes('--status')) {
      files.forEach((f) => console.log(`${done.has(f) ? 'applied' : 'pending'}  ${f}`));
      return;
    }
    for (const f of files) {
      if (done.has(f)) continue;
      try {
        await client.query('BEGIN');
        await client.query(fs.readFileSync(path.join(dir, f), 'utf8'));
        await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [f]);
        await client.query('COMMIT');
        console.log('applied', f);
      } catch (err) {
        await client.query('ROLLBACK');
        throw new Error(`Migration ${f} failed: ${err.message}`);
      }
    }
    console.log('Database is up to date.');
  } finally {
    await client.query('SELECT pg_advisory_unlock(727001)').catch(() => {});
    client.release();
    await pool.end();
  }
}
main().catch((e) => { console.error(e.message); process.exit(1); });
