#!/usr/bin/env bash
# Everything that must pass before a release. GitHub runs it on every push; run it yourself before pushing.
#
#   createdb malchin_ci
#   DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/malchin_ci bash tests/ci.sh
#
# It deletes all data in that database, so only a local one is accepted.
set -euo pipefail
cd "$(dirname "$0")/.."

node -e '
  const { hostname, pathname } = new URL(process.env.DATABASE_URL);
  if (!["localhost", "127.0.0.1"].includes(hostname) || !/(_ci|_test)$/.test(pathname)) {
    console.error("DATABASE_URL must be a local database whose name ends in _ci or _test: this script deletes its data.");
    process.exit(1);
  }'

work=$(mktemp -d)
export NODE_ENV=development DB_SSL=false SEED_PASSWORD='ChangeMe123!' UPLOAD_DIR="$work/uploads" WRANGLER_SEND_METRICS=false WRANGLER_HIDE_BANNER=true NEXT_TELEMETRY_DISABLED=1
JWT_SECRET=$(node -p 'require("crypto").randomBytes(48).toString("hex")'); export JWT_SECRET
server=''
stop() { if [ -n "$server" ]; then kill "$server" 2>/dev/null || true; wait "$server" 2>/dev/null || true; server=''; fi; }
trap 'stop; rm -rf "$work"' EXIT
wait_for() { for _ in $(seq 120); do [ "$(curl -m 5 -s -o /dev/null -w '%{http_code}' "$1")" = 200 ] && return; sleep 0.5; done; echo "No answer from $1"; cat "$work/server.log"; exit 1; }
seed() { (cd ../back && node src/db/seeds/seed.js --offline) | tail -1; }

echo '== rules'
npm test

echo '== API on an ordinary server'
(cd ../back && node src/db/migrate.js)
seed
PORT=4180 node ../back/src/server.js > "$work/server.log" 2>&1 & server=$!
wait_for http://127.0.0.1:4180/api/health
node tests/api-check.mjs http://127.0.0.1:4180/api "$SEED_PASSWORD"
stop

echo '== site and API as the Cloudflare Worker'
seed
NODE_ENV=production npm run build > "$work/build.log" 2>&1 || { tail -40 "$work/build.log"; exit 1; }
wrangler=node_modules/wrangler/bin/wrangler.js
(cd "$UPLOAD_DIR" && find . -type f | sed 's#^\./##') | while read -r photo; do
  node "$wrangler" r2 object put "malkhuu-photos/$photo" --local --persist-to "$work/state" --file "$UPLOAD_DIR/$photo" --content-type image/jpeg < /dev/null > /dev/null
done
CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE=$DATABASE_URL \
  node "$wrangler" dev --port 8791 --persist-to "$work/state" --var "JWT_SECRET:$JWT_SECRET" > "$work/server.log" 2>&1 & server=$!
wait_for http://127.0.0.1:8791/shop
node tests/api-check.mjs http://127.0.0.1:8791/api "$SEED_PASSWORD"
for page in /shop/market /shop/herders/batbayar /shop/products/11111111-1111-4111-8111-111111111111 /herder /login; do
  code=$(curl -m 10 -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:8791$page")
  echo "$code $page"; [ "$code" = 200 ]
done
echo 'all passed'
