// Demo data for Malchin Market, WITH pictures (products, animals, profile pictures).
// WARNING: every run first DELETES ALL DATA (accounts, animals, products, orders...) and every uploaded file,
// then adds the demo data again. Species reference data and the migration history are kept.
// Demo accounts: batbayar@example.mn, oyunaa@example.mn, ganbold@example.mn (herders), customer@example.mn. Password: SEED_PASSWORD.
// Photos: downloaded once from Wikimedia Commons (free licences, see images/CREDITS.md) and cached in images/cache/.
// Without internet the drawn pictures in images/fallback/ are used instead, so seeding always works offline.
const fs = require('fs');
const path = require('path');
const { pool, tx } = require('../../config/db');
const env = require('../../config/env');
const { hashPassword } = require('../../utils/password');
const { saveBuffer, isImage, UPLOAD_ROOT } = require('../../utils/upload');

const IMG = path.join(__dirname, 'images');
const CACHE = path.join(IMG, 'cache');
// Picture key -> Wikimedia Commons file names. An empty list means the drawn picture is used.
const COMMONS = {
  aaruul: ['Aaruul.jpg'],
  milk: ['Milk_glass.jpg', 'Milk_Bottles_of_the_Late_19th_century.jpg'],
  mutton: ['Lamb_meat.jpg', 'Mutton_chop.jpg'],
  beef: ['FoodMeat.jpg'],
  horsemeat: [], tarag: [], camelmilk: [], cashmere: [], felt: [],
  horse: ['Mongolian-horse.jpg', 'Naadam_2023_-_Horse_racing_09.jpg'],
  cattle: ['Bos_grunniens_at_Yundrok_Yumtso_Lake.jpg', 'Bos_grunniens_at_Letdar_on_Annapurna_Circuit.jpg'],
  camel: ['KhongorynElsCamels.jpg'],
  sheep: ['Flock_of_sheep.jpg', 'Sheep_eating_grass_edit02.jpg'],
  goat: ['Sheep_and_goats_in_Kyzyl_Kum_(Uzbekistan).jpg'],
};
const offline = process.argv.includes('--offline');
let online = !offline;

async function download(name) {
  const file = path.join(CACHE, name.replace(/[^\w.()-]/g, '_'));
  if (fs.existsSync(file)) return fs.readFileSync(file);
  if (!online) return null;
  try {
    const res = await fetch(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(name)}?width=1200`, {
      headers: { 'User-Agent': 'MalchinMarketSeed/1.0 (student demo project)' }, signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (!isImage(buf)) throw new Error('not an image');
    fs.mkdirSync(CACHE, { recursive: true });
    fs.writeFileSync(file, buf);
    return buf;
  } catch (e) {
    console.warn(`  ! ${name}: ${e.message}`);
    if (e.name === 'TimeoutError' || e.message === 'fetch failed') { // network problem, not a missing file
      online = false; console.warn('  ! No internet: using the drawn pictures from now on.');
    }
    return null;
  }
}
const used = {};
// Next photo for a key (cycles through its Commons files), else the drawn fallback.
async function picture(key) {
  const list = COMMONS[key] || [];
  if (list.length) {
    const i = used[key] = ((used[key] ?? -1) + 1) % list.length;
    const buf = await download(list[i]);
    if (buf) return buf;
  }
  return fs.readFileSync(path.join(IMG, 'fallback', `${key}.jpg`));
}
const store = async (key, folder) => saveBuffer(await picture(key), folder);

// Removes all demo/user data. Species and schema_migrations stay.
async function wipe() {
  await pool.query(`TRUNCATE users, herder_profiles, herd_counts, herd_yearly, animals, animal_weights, animal_photos,
    vaccinations, products, product_images, orders, order_items, favorites, favorite_products, reviews RESTART IDENTITY CASCADE`);
  for (const folder of ['animals', 'products', 'avatars'])
    fs.rmSync(path.join(UPLOAD_ROOT, folder), { recursive: true, force: true });
}

const ago = (n, unit) => { const d = new Date(); unit === 'y' ? d.setFullYear(d.getFullYear() - n) : d.setMonth(d.getMonth() - n); return d.toISOString().slice(0, 10); };
const day = (m, d = 15) => `2026-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const M = { Mar: 3, Jun: 6, Jul: 7, Sep: 9 };

const HERDERS = [
  { key: 'batbayar', name: 'Батбаяр Дорж', province: 'Архангай', soum: 'Цэцэрлэг', bag: '3', story: 'Дөрөв дэх үеийн малчин. Бэлчээрээ амраахын тулд жилд дөрвөн удаа нүүдэллэдэг.', herd: { horse: 42, cattle: 30, camel: 8, sheep: 180, goat: 120 } },
  { key: 'oyunaa', name: 'Оюунаа Болд', province: 'Өвөрхангай', soum: 'Арвайхээр', bag: '1', story: 'Манай ямаа говийн захад бэлчдэг. Хавар бүр ноолуураа гараар самнадаг.', herd: { horse: 12, cattle: 8, camel: 14, sheep: 90, goat: 260 } },
  { key: 'ganbold', name: 'Ганболд Ц.', province: 'Хөвсгөл', soum: 'Мөрөн', bag: '5', story: 'Нуурын эрэгт сүүний үхэр маллдаг. Сүү маань Мөрөн хотод тэр өглөөдөө хүрдэг.', herd: { horse: 20, cattle: 55, camel: 0, sheep: 60, goat: 40 } },
];
const ANIMALS = [ // tag, species, breed, sex, age, purpose, status, public, weights, [vaccine, date, state]
  ['M-214', 'horse', 'Монгол', 'Gelding', [4, 'y'], 'Breeding', 'healthy', true, [['Mar', 310], ['Jun', 335], ['Sep', 362]], ['Боом', day(5, 12), 'vet']],
  ['M-221', 'horse', 'Монгол', 'Mare', [1, 'y'], 'Breeding', 'healthy', false, [['Mar', 190], ['Jun', 230], ['Sep', 262]]],
  ['M-230', 'horse', 'Монгол', 'Mare', [6, 'm'], 'Breeding', 'healthy', false, [['Jun', 95], ['Sep', 140]]],
  ['C-087', 'cattle', 'Сарлаг', 'Cow', [5, 'y'], 'Dairy', 'vaccinated', true, [['Mar', 390], ['Jun', 405], ['Sep', 418]], ['Бруцеллёз', '2026-11-03', 'due']],
  ['C-090', 'cattle', 'Сарлаг', 'Bull', [3, 'm'], 'Beef', 'healthy', false, [['Jul', 70], ['Sep', 98]], ['Бруцеллёз', '2026-11-15', 'due']],
  ['T-031', 'camel', 'Хос бөхт', 'Female', [7, 'y'], 'Milk', 'healthy', true, [['Mar', 520], ['Jun', 540], ['Sep', 556]], ['Боом', day(5, 8), 'vet']],
  ['T-040', 'camel', 'Хос бөхт', 'Male', [8, 'm'], 'Breeding', 'for_sale', true, [['Jun', 120], ['Sep', 165]]],
  ['S-1033', 'sheep', 'Халх', 'Ram', [2, 'y'], 'Meat', 'for_sale', true, [['Mar', 52], ['Jun', 64], ['Sep', 78]], ['Хонины цэцэг', day(9, 1), 'due']],
  ['S-1034', 'sheep', 'Халх', 'Ewe', [3, 'y'], 'Wool', 'vaccinated', true, [['Mar', 48], ['Sep', 61]], ['Хонины цэцэг', day(6, 2), 'done']],
  ['S-1100', 'sheep', 'Баяд', 'Ewe', [5, 'm'], 'Breeding', 'healthy', false, [['Jun', 14], ['Sep', 32]]],
  ['G-402', 'goat', 'Говь', 'Doe', [3, 'y'], 'Cashmere', 'healthy', false, [['Mar', 30], ['Jun', 36], ['Sep', 40]], ['Шүлхий', day(6, 20), 'vet']],
  ['G-410', 'goat', 'Говь', 'Doe', [4, 'm'], 'Cashmere', 'healthy', false, [['Jun', 8], ['Sep', 19]]],
];
const PRODUCTS = [ // herder, name, category, species, price, unit, qty, description, pickup, delivery, pictures (first = cover)
  ['batbayar', 'Аарц, ааруул', 'dairy', 'cattle', 18000, '500 г', 40, 'Наранд хатаасан үхрийн сүүний ааруул, чихэргүй.', true, true, ['aaruul', 'cattle', 'milk']],
  ['ganbold', 'Шинэ үнээний сүү', 'dairy', 'cattle', 3500, '1 л', 120, 'Үүрээр саасан. Зөвхөн Мөрөнд очиж авна.', true, false, ['milk', 'cattle']],
  ['batbayar', 'Хонины мах, хагас гулууз', 'meat', 'sheep', 320000, '≈ 18 кг', 6, 'Намрын тарган хонь.', true, true, ['mutton', 'mutton', 'sheep']],
  ['oyunaa', 'Гараар самнасан ноолуур', 'cashmere', 'goat', 95000, '100 г', 25, 'Будаагүй, самнасан түүхий ноолуур.', false, true, ['cashmere', 'goat']],
  ['oyunaa', 'Хонины ноосон эсгий', 'wool', 'sheep', 45000, '1 м²', 15, 'Уламжлалт аргаар хийсэн байгалийн саарал эсгий.', true, true, ['felt', 'sheep']],
  ['ganbold', 'Хатаасан сарлагийн тараг', 'dairy', 'cattle', 14000, '400 г', 30, 'Исгэлэн, хатуувтар, бага багаар хийдэг.', false, true, ['tarag', 'aaruul', 'cattle']],
  ['oyunaa', 'Шинэ ингэний сүү', 'dairy', 'camel', 9000, '1 л', 20, 'Хос бөхт ингэний сүү, өглөө бүр саадаг.', true, false, ['camelmilk', 'camel']],
  ['batbayar', 'Адууны мах, 5 кг', 'meat', 'horse', 60000, '5 кг', 10, 'Намрын тарган адуу, тэр өдөртөө савласан.', true, true, ['horsemeat', 'horse']],
  ['ganbold', 'Үхрийн мах, 5 кг', 'meat', 'cattle', 70000, '5 кг', 12, 'Бэлчээрийн сарлагийн мах.', true, false, ['beef', 'cattle']],
];

async function main() {
  if (env.nodeEnv === 'production' && !process.argv.includes('--force')) throw new Error('NODE_ENV=production: seed would delete all data. Add --force if you really mean it.');
  console.log('Deleting all data and uploaded files...');
  await wipe();
  const pw = await hashPassword(env.seedPassword);

  // Pictures are prepared before the transaction (downloads can be slow); files are written to back/uploads/.
  console.log(offline ? 'Preparing pictures (offline: drawn pictures)...' : 'Preparing pictures (Wikimedia Commons, drawn pictures if offline)...');
  const avatars = {};
  for (const k of ['batbayar', 'oyunaa', 'ganbold', 'customer'])
    avatars[k] = saveBuffer(fs.readFileSync(path.join(IMG, 'avatars', `${k}.jpg`)), 'avatars');
  const productPics = [];
  for (const pr of PRODUCTS) { const urls = []; for (const key of pr[10]) urls.push(await store(key, 'products')); productPics.push(urls); }
  const animalPics = [];
  for (const an of ANIMALS) animalPics.push([await store(an[1], 'animals'), ...(an[7] ? [await store(an[1], 'animals')] : [])]);

  await tx(async (c) => {
    const ids = {};
    for (const h of HERDERS) {
      const u = (await c.query("INSERT INTO users (role, email, password_hash, full_name, avatar_url) VALUES ('herder',$1,$2,$3,$4) RETURNING id", [`${h.key}@example.mn`, pw, h.name, avatars[h.key]])).rows[0];
      ids[h.key] = u.id;
      await c.query('INSERT INTO herder_profiles (user_id, slug, display_name, province, soum, bag, story) VALUES ($1,$2,$3,$4,$5,$6,$7)', [u.id, h.key, h.name, h.province, h.soum, h.bag, h.story]);
      for (const [sp, n] of Object.entries(h.herd)) await c.query('INSERT INTO herd_counts (herder_id, species_code, head_count) VALUES ($1,$2,$3)', [u.id, sp, n]);
    }
    const cust = (await c.query("INSERT INTO users (role, email, password_hash, full_name, avatar_url) VALUES ('customer','customer@example.mn',$1,'Сарнай',$2) RETURNING id", [pw, avatars.customer])).rows[0].id;

    // Sample herd history for the Insights page (batbayar total = 380).
    for (const [y, t] of [[2022, 340], [2023, 352], [2024, 361], [2025, 369], [2026, 380]])
      await c.query('INSERT INTO herd_yearly (herder_id, year, total_head, births, purchases, sales, losses) VALUES ($1,$2,$3,$4,$5,$6,$7)',
        [ids.batbayar, y, t, y === 2026 ? 38 : 30, y === 2026 ? 6 : 4, y === 2026 ? 24 : 20, y === 2026 ? 9 : 7]);

    for (const [ai, [tag, sp, breed, sex, [n, u], purpose, status, pub, weights, vx]] of ANIMALS.entries()) {
      const a = (await c.query(`INSERT INTO animals (herder_id, tag, species_code, breed, sex, purpose, birth_date, status, is_public, care_notes)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'Туршилтын тэмдэглэл.') RETURNING id`, [ids.batbayar, tag, sp, breed, sex, purpose, ago(n, u), status, pub])).rows[0].id;
      for (const [m, kg] of weights) await c.query('INSERT INTO animal_weights (animal_id, recorded_on, weight_kg) VALUES ($1,$2,$3)', [a, day(M[m]), kg]);
      // Photos dated like the weigh-ins; the newest one is the card picture.
      for (const [pi, url] of animalPics[ai].entries())
        await c.query('INSERT INTO animal_photos (animal_id, url, taken_on, caption) VALUES ($1,$2,$3,$4)',
          [a, url, day(M[weights[Math.max(0, weights.length - animalPics[ai].length + pi)][0]]), pi === animalPics[ai].length - 1 ? 'Сүүлийн зураг' : null]);
      if (vx) { // state: 'vet' = done and vet-verified, 'done' = done (herder entry), 'due' = not given yet (upcoming or overdue by date)
        const [vac, d, state] = vx, given = state !== 'due';
        await c.query('INSERT INTO vaccinations (animal_id, vaccine, due_on, administered_on, verified_by_vet, verified_by) VALUES ($1,$2,$3,$4,$5,$6)',
          [a, vac, given ? null : d, given ? d : null, state === 'vet', state === 'vet' ? 'Малын эмч Р. Энхтуяа' : null]);
      }
    }
    for (const [pi, [h, name, cat, sp, price, unit, qty, desc, pick, del]] of PRODUCTS.entries()) {
      const id = (await c.query(`INSERT INTO products (herder_id, species_code, name, category, description, price_mnt, unit, quantity_available, pickup_available, delivery_available)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`, [ids[h], sp, name, cat, desc, price, unit, qty, pick, del])).rows[0].id;
      for (const [pos, url] of productPics[pi].entries())
        await c.query('INSERT INTO product_images (product_id, url, position) VALUES ($1,$2,$3)', [id, url, pos]);
    }

    const p = (await c.query("SELECT id, price_mnt, name FROM products WHERE name = 'Аарц, ааруул'")).rows[0];
    const o = (await c.query("INSERT INTO orders (customer_id, herder_id, fulfilment, total_mnt) VALUES ($1,$2,'delivery',$3) RETURNING id", [cust, ids.batbayar, p.price_mnt * 2])).rows[0];
    await c.query('INSERT INTO order_items (order_id, product_id, product_name, unit_price_mnt, quantity) VALUES ($1,$2,$3,$4,2)', [o.id, p.id, p.name, p.price_mnt]);
    await c.query('UPDATE products SET quantity_available = quantity_available - 2 WHERE id = $1', [p.id]);
    await c.query("INSERT INTO reviews (herder_id, customer_id, rating, comment) VALUES ($1,$2,5,'Ааруул нь эмээгийн минь хийдэг шиг амттай.')", [ids.batbayar, cust]);
  });
  const n = (await pool.query('SELECT (SELECT count(*) FROM product_images) AS p, (SELECT count(*) FROM animal_photos) AS a')).rows[0];
  console.log(`Seeded with ${n.p} product photos and ${n.a} animal photos. Sign in as customer@example.mn or batbayar@example.mn with the SEED_PASSWORD.`);
}
main().catch((e) => { console.error(e.message); process.exit(1); }).finally(() => pool.end());
