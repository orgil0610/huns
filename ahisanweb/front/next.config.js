// EXPORT=1 (set by cloudflare/build.mjs) builds plain files into front/out, so no Next.js server runs online.
// Without it, `npm run dev` and `npm run build` work as before.
module.exports = process.env.EXPORT ? { output: 'export' } : {};
