// Entry of the Worker. /api/... is the Express app from back/, /uploads/... is R2, everything else is the static site.
import { createServer } from 'node:http';
import { httpServerHandler } from 'cloudflare:node';
import { env } from 'cloudflare:workers';
import { cloudflarePlatform, withDatabase } from './platform.mjs';
import { usePlatform } from '../../back/src/platform/index.js';
import { pageFor } from './pages.mjs';

let api; // the Express app is built on the first API request: pages and photos never pay for it

async function apiHandler() {
  usePlatform(cloudflarePlatform);
  const { default: app } = await import('../../back/src/app.js');
  return httpServerHandler(createServer(app));
}

export default {
  async fetch(request, _env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      api ??= await apiHandler();
      return withDatabase(ctx, () => api.fetch(request, env, ctx));
    }
    if (url.pathname.startsWith('/uploads/')) return photo(request, url);
    return page(request, url);
  },
};

const PHOTO_KEY = /^\/uploads\/((?:animals|products|avatars)\/[0-9a-f-]{36}\.(?:jpg|png|webp))$/;

async function photo(request, url) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  const key = PHOTO_KEY.exec(url.pathname)?.[1];
  // Only the header browsers send for a cached photo. R2 throws on a malformed one, so its form is checked.
  const known = /^(W\/)?"([^"]+)"$/.exec(request.headers.get('If-None-Match') ?? '')?.[2];
  const object = key && await env.PHOTOS.get(key, known ? { onlyIf: { etagDoesNotMatch: known } } : {});
  if (!object) return new Response('Not found', { status: 404 });
  const headers = new Headers({
    ETag: object.httpEtag,
    'Cache-Control': 'public, max-age=31536000, immutable', // every photo has its own random name
    'X-Content-Type-Options': 'nosniff',
  });
  object.writeHttpMetadata(headers);
  return object.body ? new Response(object.body, { headers }) : new Response(null, { status: 304, headers });
}

/** Files that exist never get here. What is left: pages with an id in the address, and real 404s. */
async function page(request, url) {
  const file = pageFor(url.pathname);
  if (file) return env.ASSETS.fetch(new Request(new URL(file, url), request));
  const missing = await env.ASSETS.fetch(new Request(new URL('/404', url)));
  return new Response(missing.body, { status: 404, headers: missing.headers });
}
