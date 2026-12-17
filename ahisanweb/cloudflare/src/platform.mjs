// The Cloudflare version of back/src/platform/node.js: PostgreSQL through Hyperdrive, photos in R2, Rate Limiting binding.
import { AsyncLocalStorage } from 'node:async_hooks';
import { env } from 'cloudflare:workers';
import pg from 'pg';
import { network } from './network.mjs';

// A Worker may not reuse a connection opened by another request, so every request gets its own small pool.
// Opening one is cheap: Hyperdrive keeps the real connections to the database open.
const requestPool = new AsyncLocalStorage();

/** Runs handle() with its own database pool and closes the pool after the response. */
export async function withDatabase(ctx, handle) {
  const pool = new pg.Pool({ connectionString: env.HYPERDRIVE.connectionString, max: 5 });
  // While closing, the runtime reports each socket as closed: expected, so only earlier errors are logged.
  pool.on('error', (err) => { if (!pool.ending) console.error('PostgreSQL error', err.message); });
  try {
    return await requestPool.run(pool, handle);
  } finally {
    ctx.waitUntil(pool.end().catch((err) => console.error('Pool did not close', err.message)));
  }
}

export const cloudflarePlatform = {
  servesUploads: false, // worker.mjs answers /uploads/... from R2
  pool() {
    const pool = requestPool.getStore();
    if (!pool) throw new Error('Database used outside a request');
    return pool;
  },
  storage: {
    put: (key, bytes, type) => env.PHOTOS.put(key, bytes, { httpMetadata: { contentType: type } }),
    remove: (key) => env.PHOTOS.delete(key),
  },
  visitor: (req) => network(req.headers['cf-connecting-ip'] ?? 'unknown'), // set by Cloudflare, a visitor cannot fake it
  async rateLimit({ name, key }) {
    const limiter = name === 'write' ? env.WRITE_LIMIT : env.AUTH_LIMIT;
    const { success } = await limiter.limit({ key: `${name}:${key}` });
    return success;
  },
};
