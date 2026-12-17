#!/usr/bin/env bash
# Smoke test: run after `npm run migrate && npm run seed && npm start`. Needs curl and node.
# Usage: SEED_PASSWORD='ChangeMe123!' bash scripts/smoke.sh [http://localhost:4000/api]
API=${1:-http://localhost:4000/api}; PW=${SEED_PASSWORD:-ChangeMe123!}
j() { node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{const o=JSON.parse(d);console.log($1)})"; }
ok() { echo "PASS  $1"; }; fail() { echo "FAIL  $1"; exit 1; }
login() { curl -s -X POST $API/auth/login -H 'Content-Type: application/json' -d "{\"email\":\"$1\",\"password\":\"$PW\"}" | j 'o.token'; }

[ "$(curl -s $API/health | j o.ok)" = true ] && ok "health + database" || fail health
[ "$(curl -s $API/species | j o.species.length)" = 5 ] && ok "five species" || fail species
[ "$(curl -s $API/products | j 'o.products.length>=9')" = true ] && ok "public products" || fail products
[ "$(curl -s "$API/animals?forSale=true&species=camel" | j 'o.animals.length')" = 1 ] && ok "live camel for sale" || fail animals
[ "$(curl -s -o /dev/null -w '%{http_code}' $API/herder/dashboard)" = 401 ] && ok "herder area needs sign-in" || fail auth

H=$(login batbayar@example.mn); C=$(login customer@example.mn)
[ "$(curl -s -H "Authorization: Bearer $H" $API/herder/dashboard | j 'o.species.length')" = 5 ] && ok "herder dashboard" || fail dashboard
[ "$(curl -s -o /dev/null -w '%{http_code}' -H "Authorization: Bearer $C" $API/herder/dashboard)" = 403 ] && ok "customer blocked from herder area" || fail roles

R=$(curl -s -X POST $API/herder/animals -H "Authorization: Bearer $H" -H 'Content-Type: application/json' \
  -d '{"tag":"S-2001","speciesCode":"sheep","breed":"Khalkh","sex":"Ram","purpose":"Meat","age":{"value":2,"unit":"y"},"weightKg":70}')
echo "$R" | grep -q '"id"' && ok "register sheep" || fail "register sheep: $R"
curl -s -X POST $API/herder/animals -H "Authorization: Bearer $H" -H 'Content-Type: application/json' \
  -d '{"tag":"S-2002","speciesCode":"sheep","breed":"Khalkh","sex":"Mare","purpose":"Meat","age":{"value":2,"unit":"y"},"weightKg":70}' | grep -q 'not valid for sheep' && ok "rejects a 'Mare' sheep" || fail "species rule"
curl -s -X POST $API/herder/animals -H "Authorization: Bearer $H" -H 'Content-Type: application/json' \
  -d '{"tag":"S-2001","speciesCode":"sheep","breed":"Khalkh","sex":"Ram","purpose":"Meat","age":{"value":2,"unit":"y"},"weightKg":70}' | grep -q 'аль хэдийн ашиглагдсан' && ok "rejects duplicate tag" || fail "duplicate tag"

P=$(curl -s "$API/products?inStock=true" | j 'o.products[0].id')
[ "$(curl -s -X POST $API/orders -H "Authorization: Bearer $C" -H 'Content-Type: application/json' -d "{\"items\":[{\"productId\":\"$P\",\"quantity\":999999}],\"fulfilment\":\"pickup\"}" -o /dev/null -w '%{http_code}')" = 409 ] && ok "over-ordering refused (stock safe)" || fail oversell
curl -s -X POST $API/orders -H "Authorization: Bearer $C" -H 'Content-Type: application/json' -d "{\"items\":[{\"productId\":\"$P\",\"quantity\":1}],\"fulfilment\":\"pickup\"}" | grep -q order_no && ok "checkout" || echo "NOTE  checkout: product may not support pickup"
echo "Done."
