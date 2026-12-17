// Builds the static site for the Worker: front/ -> front/out, with the API on the same address (/api).
import { spawnSync } from 'node:child_process';
import { copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const build = spawnSync('npm', ['run', 'build'], {
  cwd: here('../front'),
  stdio: 'inherit',
  env: { ...process.env, EXPORT: '1', NEXT_PUBLIC_API_URL: '/api', NEXT_TELEMETRY_DISABLED: '1' },
});
if (build.status !== 0) process.exit(build.status ?? 1);
for (const file of ['_headers', '_redirects']) copyFileSync(here(`./site/${file}`), here(`../front/out/${file}`));
