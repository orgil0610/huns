// End-to-end check of every API feature, with the demo data loaded. It leaves test accounts and rows behind, so use a test database.
//   node tests/api-check.mjs http://localhost:4000/api [demo password]
const API = process.argv[2], PW = process.argv[3] ?? 'ChangeMe123!';
let pass = 0; const fails = [];
const ok = (name, cond, info = '') => { if (cond) { pass++; } else { fails.push(name); } console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}${cond ? '' : '  -> ' + info}`); };
const call = async (method, path, { token, body, headers = {} } = {}) => {
  const r = await fetch(API + path, { signal: AbortSignal.timeout(15000), method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers }, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
  const text = await r.text(); let data = null; try { data = JSON.parse(text); } catch { data = text; }
  return { s: r.status, d: data, h: r.headers };
};
const rnd = Math.random().toString(36).slice(2, 8);
const login = async (e) => (await call('POST', '/auth/login', { body: { email: e, password: PW } })).d.token;
const PNG = 'data:image/png;base64,' + Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(300, 7)]).toString('base64');

// public
for (const [p, k, n] of [['/species', 'species', 5], ['/herders', 'herders', 3], ['/products', 'products', 9], ['/animals', 'animals', 4]]) { const r = await call('GET', p); ok(`GET ${p}`, r.s === 200 && r.d[k].length >= n, JSON.stringify(r.d).slice(0, 200)); }
const products = (await call('GET', '/products')).d.products;
ok('filter: meat only', (await call('GET', '/products?category=meat')).d.products.every((p) => p.category === 'meat'));
ok('filter: Mongolian search', (await call('GET', '/products?q=' + encodeURIComponent('ааруул'))).d.products.length === 1);
ok('sort by price', (await call('GET', '/products?sort=price_asc')).d.products.every((p, i, a) => !i || a[i - 1].price_mnt <= p.price_mnt));
ok('bad category is 400', (await call('GET', '/products?category=x')).s === 400);
const prod = (await call('GET', `/products/${products[0].id}`)).d.product; ok('product detail has photos', prod.images.length >= 1);
const photo = prod.images[0].url; const img = await fetch(photo.startsWith('/') ? new URL(API).origin + photo : photo); ok('photo loads', img.status === 200 && /^image\//.test(img.headers.get('content-type')), `${img.status} ${photo}`);
ok('herder page', (await call('GET', '/herders/batbayar')).d.herder?.reviews.length >= 1);
ok('unknown id is 404', (await call('GET', '/products/00000000-0000-4000-8000-000000000000')).s === 404);
ok('bad id is 400', (await call('GET', '/products/abc')).s === 400);

// accounts
const reg = await call('POST', '/auth/register', { body: { role: 'customer', email: `c-${rnd}@example.mn`, password: 'Password123', fullName: 'Тест Худалдан' } }); ok('register customer', reg.s === 201 && reg.d.token, JSON.stringify(reg.d));
ok('same email refused', (await call('POST', '/auth/register', { body: { role: 'customer', email: `C-${rnd}@example.mn`, password: 'Password123', fullName: 'x' } })).s === 409);
const regH = await call('POST', '/auth/register', { body: { role: 'herder', email: `h-${rnd}@example.mn`, password: 'Password123', fullName: 'Тест Малчин', province: 'Төв' } }); ok('register herder', regH.s === 201);
ok('wrong password is 401', (await call('POST', '/auth/login', { body: { email: 'batbayar@example.mn', password: 'wrong-password' } })).s === 401);
const H = await login('batbayar@example.mn'), C = reg.d.token, H2 = regH.d.token; ok('demo herder signs in', !!H);
ok('me', (await call('GET', '/auth/me', { token: H })).d.user?.role === 'herder'); ok('no password hash in answers', !JSON.stringify([reg.d, (await call('GET', '/auth/me', { token: H })).d]).includes('password'));
ok('forged token is 401', (await call('GET', '/auth/me', { token: 'a.b.c' })).s === 401);
ok('customer kept out of herder area', (await call('GET', '/herder/dashboard', { token: C })).s === 403);

// herder
for (const p of ['dashboard', 'insights', 'animals', 'vaccinations', 'products', 'orders', 'profile']) { const r = await call('GET', `/herder/${p}`, { token: H }); ok(`herder ${p}`, r.s === 200, JSON.stringify(r.d).slice(0, 200)); }
const tag = `S-${Math.floor(10000 + Math.random() * 89999)}`; const aBody = { tag, speciesCode: 'sheep', breed: 'Халх', sex: 'Ram', purpose: 'Meat', age: { value: 2, unit: 'y' }, weightKg: 70 };
const an = await call('POST', '/herder/animals', { token: H, body: aBody }); ok('add animal', an.s === 201, JSON.stringify(an.d));
ok('duplicate tag is 409', (await call('POST', '/herder/animals', { token: H, body: aBody })).s === 409);
ok('a Mare sheep is refused', (await call('POST', '/herder/animals', { token: H, body: { ...aBody, tag: 'S-9', sex: 'Mare' } })).s === 400);
ok('add weight', (await call('POST', `/herder/animals/${an.d.id}/weights`, { token: H, body: { recordedOn: '2026-12-01', weightKg: 66.5 } })).s === 201);
const ph = await call('POST', `/herder/animals/${an.d.id}/photos`, { token: H, body: { dataUrl: PNG, takenOn: '2026-12-01' } }); ok('upload animal photo', ph.s === 201, JSON.stringify(ph.d));
ok('not-an-image upload refused', (await call('POST', `/herder/animals/${an.d.id}/photos`, { token: H, body: { dataUrl: 'data:image/png;base64,' + Buffer.alloc(300, 65).toString('base64') } })).s === 400);
const va = await call('POST', `/herder/animals/${an.d.id}/vaccinations`, { token: H, body: { vaccine: 'Боом', dueOn: '2027-01-10' } }); ok('schedule vaccine', va.s === 201);
ok('complete vaccine', (await call('PATCH', `/herder/vaccinations/${va.d.vaccination.id}/complete`, { token: H, body: { administeredOn: '2026-12-10' } })).s === 200);
const bulk = await call('POST', '/herder/vaccinations/bulk', { token: H, body: { animalIds: [an.d.id], vaccine: 'Шүлхий', administeredOn: '2026-12-11' } }); ok('bulk vaccine', bulk.s === 201 && bulk.d.created === 1, JSON.stringify(bulk.d));
const det = (await call('GET', `/herder/animals/${an.d.id}`, { token: H })).d.animal; ok('animal detail complete', det.weights.length === 2 && det.photos.length === 1 && det.vaccinations.length === 2 && det.vaccination_status === 'up_to_date' && Number(det.latest_weight_kg) === 70, JSON.stringify(det).slice(0, 400));
ok('dates are not shifted', det.weights[0].recorded_on === '2026-12-01', det.weights[0].recorded_on);
ok('private animal hidden from shop', (await call('GET', `/animals/${an.d.id}`)).s === 404);
ok('make public', (await call('PATCH', `/herder/animals/${an.d.id}`, { token: H, body: { isPublic: true, careNotes: 'ХУВИЙН ТЭМДЭГЛЭЛ' } })).s === 200);
const pub = await call('GET', `/animals/${an.d.id}`); ok('public animal visible', pub.s === 200); ok('private care notes not public', !JSON.stringify(pub.d).includes('ХУВИЙН'), 'care_notes is in the public answer');
ok("other herder can't read it", (await call('GET', `/herder/animals/${an.d.id}`, { token: H2 })).s === 404);
ok("other herder can't change it", (await call('PATCH', `/herder/animals/${an.d.id}`, { token: H2, body: { status: 'sold' } })).s === 404);
const np = await call('POST', '/herder/products', { token: H, body: { name: `Тест ${rnd}`, category: 'meat', speciesCode: 'sheep', priceMnt: 5000, unit: '1 кг', quantityAvailable: 5, images: [PNG, PNG, PNG], deliveryAvailable: true } }); ok('add product with 3 photos', np.s === 201, JSON.stringify(np.d));
let mine = (await call('GET', `/products/${np.d.id}`)).d.product; ok('photos kept in order', mine.images.length === 3 && mine.image_url === mine.images[0].url);
ok('change cover', (await call('PUT', `/herder/products/${np.d.id}/images/${mine.images[2].id}/cover`, { token: H })).s === 200); ok('cover changed', (await call('GET', `/products/${np.d.id}`)).d.product.image_url === mine.images[2].url);
ok('delete one photo', (await call('DELETE', `/herder/products/${np.d.id}/images/${mine.images[0].id}`, { token: H })).s === 204);
ok("other herder can't delete product", (await call('DELETE', `/herder/products/${np.d.id}`, { token: H2 })).s === 404);
ok('profile save', (await call('PATCH', '/herder/profile', { token: H, body: { phone: '99112233' } })).d.profile?.phone === '99112233');
ok('phone not public', !JSON.stringify((await call('GET', '/herders/batbayar')).d).includes('99112233'));
ok('avatar', (await call('PUT', '/auth/me/avatar', { token: C, body: { dataUrl: PNG } })).d.user?.avatar_url?.length > 5);

// one key per checkout
const regC2 = await call('POST', '/auth/register', { body: { role: 'customer', email: `c-${rnd}b@example.mn`, password: 'Password123', fullName: 'Тест Хоёр' } }), C2 = regC2.d.token;
const big = await call('POST', '/herder/products', { token: H2, body: { name: `Их ${rnd}`, category: 'other', priceMnt: 2000000, unit: '1', quantityAvailable: 5000 } });
const order = (body) => call('POST', '/orders', { token: C2, body: { fulfilment: 'pickup', items: [{ productId: big.d.id, quantity: 1 }], ...body } });
const key = crypto.randomUUID(), twice = await Promise.all([order({ checkoutKey: key }), order({ checkoutKey: key })]), later = await order({ checkoutKey: key });
ok('same checkout sent three times is one order', new Set([...twice, later].map((r) => r.d.orders?.[0].order_no)).size === 1 && (await call('GET', `/products/${big.d.id}`)).d.product.quantity_available === 4999);
ok('a total above the limit is 400', (await order({ items: [{ productId: big.d.id, quantity: 4000 }] })).s === 400);
const many = await Promise.all(Array.from({ length: 12 }, () => order({}))); ok('at most 10 orders waiting per customer', many.filter((r) => r.s === 201).length === 9 && many.every((r) => [201, 409].includes(r.s)), many.map((r) => r.s).join(' '));
const imgs = await Promise.all(Array.from({ length: 4 }, () => call('POST', `/herder/products/${big.d.id}/images`, { token: H2, body: { images: [PNG, PNG, PNG] } }))); ok('8 photos per product, also in parallel', (await call('GET', `/products/${big.d.id}`)).d.product.images.length === 6 && imgs.filter((r) => r.s === 201).length === 2, imgs.map((r) => r.s).join(' '));
ok('text with a zero character is 400', (await call('GET', '/products?q=%00')).s === 400); ok('huge price filter works', (await call('GET', '/products?maxPrice=99999999999')).s === 200);
ok('31 February is 400', (await call('POST', `/herder/animals/${an.d.id}/weights`, { token: H, body: { recordedOn: '2026-02-31', weightKg: 5 } })).s === 400);

// customer: 12 people want the last 5
const buyers = await Promise.all(Array.from({ length: 12 }, () => call('POST', '/orders', { token: C, body: { items: [{ productId: np.d.id, quantity: 1 }], fulfilment: 'delivery' } })));
const won = buyers.filter((b) => b.s === 201).length; ok('12 orders at once for 5 items: exactly 5 succeed', won === 5 && buyers.every((b) => [201, 409].includes(b.s)), buyers.map((b) => b.s).join(' '));
ok('stock is 0, never below', (await call('GET', `/products/${np.d.id}`)).d.product.quantity_available === 0);
const orders = (await call('GET', '/orders', { token: C })).d.orders; ok('my orders', orders.length === 5 && orders[0].items[0].name === `Тест ${rnd}`);
ok('price is taken from the server', orders[0].total_mnt === 5000);
for (const s of ['preparing', 'ready', 'completed']) ok(`order to ${s}`, (await call('POST', `/herder/orders/${orders[0].id}/advance`, { token: H })).d.order?.status === s);
ok('finished order stays finished', (await call('POST', `/herder/orders/${orders[0].id}/advance`, { token: H })).s === 400);
ok('review before the order arrives is refused', (await call('PUT', `/herders/${(await call('GET', '/herders/batbayar')).d.herder.id}/review`, { token: regC2.d.token, body: { rating: 5 } })).s === 403);
ok("other herder can't advance", (await call('POST', `/herder/orders/${orders[1].id}/advance`, { token: H2 })).s === 404);
const bh = (await call('GET', '/herders/batbayar')).d.herder.id; ok('review after order', (await call('PUT', `/herders/${bh}/review`, { token: C, body: { rating: 5, comment: 'сайн' } })).s === 201);
ok('review without order refused', (await call('PUT', `/herders/${(await call('GET', '/herders/oyunaa')).d.herder.id}/review`, { token: C, body: { rating: 1 } })).s === 403);
ok('heart herder and product', (await call('PUT', `/favorites/${bh}`, { token: C })).s === 204 && (await call('PUT', `/favorites/products/${products[0].id}`, { token: C })).s === 204);
const fav = (await call('GET', '/favorites/products', { token: C })).d.favorites[0]; ok('favourite can be put in the cart (pickup/delivery known)', typeof fav?.pickup_available === 'boolean', 'pickup_available missing'); ok('favourite shows its photo', 'image_url' in (fav ?? {}), 'image_url missing');
ok('delete product, order history stays', (await call('DELETE', `/herder/products/${np.d.id}`, { token: H })).s === 204 && (await call('GET', '/orders', { token: C })).d.orders[0].items[0].name === `Тест ${rnd}`);
ok('SQL in search stays text', (await call('GET', '/products?q=' + encodeURIComponent("'; DROP TABLE users;--"))).s === 200 && (await call('GET', '/species')).s === 200);
const huge = await call('POST', '/herder/products', { body: JSON.stringify({ x: 'a'.repeat(12e6) }) }); ok('12 MB from a stranger is refused', [401, 413].includes(huge.s), `answered ${huge.s}`);
console.log(`\n${pass} ok, ${fails.length} failed`); for (const f of fails) console.log(' - ' + f);
process.exitCode = fails.length ? 1 : 0;
