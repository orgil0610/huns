// Demo data copied from the Malchin Market prototype. Safe to re-run: it stops if already seeded.
// Demo accounts: batbayar@example.mn, oyunaa@example.mn, ganbold@example.mn (herders), customer@example.mn. Password: SEED_PASSWORD.
const { pool, tx } = require('../../config/db');
const env = require('../../config/env');
const { hashPassword } = require('../../utils/password');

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
const PRODUCTS = [ // herder, name, category, species, price, unit, qty, description, pickup, delivery
  ['batbayar', 'Аарц, ааруул', 'dairy', 'cattle', 18000, '500 г', 40, 'Наранд хатаасан үхрийн сүүний ааруул, чихэргүй.', true, true],
  ['ganbold', 'Шинэ үнээний сүү', 'dairy', 'cattle', 3500, '1 л', 120, 'Үүрээр саасан. Зөвхөн Мөрөнд очиж авна.', true, false],
  ['batbayar', 'Хонины мах, хагас гулууз', 'meat', 'sheep', 320000, '≈ 18 кг', 6, 'Намрын тарган хонь.', true, true],
  ['oyunaa', 'Гараар самнасан ноолуур', 'cashmere', 'goat', 95000, '100 г', 25, 'Будаагүй, самнасан түүхий ноолуур.', false, true],
  ['oyunaa', 'Хонины ноосон эсгий', 'wool', 'sheep', 45000, '1 м²', 15, 'Уламжлалт аргаар хийсэн байгалийн саарал эсгий.', true, true],
  ['ganbold', 'Хатаасан сарлагийн тараг', 'dairy', 'cattle', 14000, '400 г', 30, 'Исгэлэн, хатуувтар, бага багаар хийдэг.', false, true],
  ['oyunaa', 'Шинэ ингэний сүү', 'dairy', 'camel', 9000, '1 л', 20, 'Хос бөхт ингэний сүү, өглөө бүр саадаг.', true, false],
  ['batbayar', 'Адууны мах, 5 кг', 'meat', 'horse', 60000, '5 кг', 10, 'Намрын тарган адуу, тэр өдөртөө савласан.', true, true],
  ['ganbold', 'Үхрийн мах, 5 кг', 'meat', 'cattle', 70000, '5 кг', 12, 'Бэлчээрийн сарлагийн мах.', true, false],
];

async function main() {
  if ((await pool.query("SELECT 1 FROM users WHERE email = 'batbayar@example.mn'")).rowCount) { console.log('Already seeded.'); return; }
  const pw = await hashPassword(env.seedPassword);
  await tx(async (c) => {
    const ids = {};
    for (const h of HERDERS) {
      const u = (await c.query("INSERT INTO users (role, email, password_hash, full_name) VALUES ('herder',$1,$2,$3) RETURNING id", [`${h.key}@example.mn`, pw, h.name])).rows[0];
      ids[h.key] = u.id;
      await c.query('INSERT INTO herder_profiles (user_id, slug, display_name, province, soum, bag, story) VALUES ($1,$2,$3,$4,$5,$6,$7)', [u.id, h.key, h.name, h.province, h.soum, h.bag, h.story]);
      for (const [sp, n] of Object.entries(h.herd)) await c.query('INSERT INTO herd_counts (herder_id, species_code, head_count) VALUES ($1,$2,$3)', [u.id, sp, n]);
    }
    const cust = (await c.query("INSERT INTO users (role, email, password_hash, full_name) VALUES ('customer','customer@example.mn',$1,'Сарнай') RETURNING id", [pw])).rows[0].id;

    // Sample herd history for the Insights page (batbayar total = 380).
    for (const [y, t] of [[2022, 340], [2023, 352], [2024, 361], [2025, 369], [2026, 380]])
      await c.query('INSERT INTO herd_yearly (herder_id, year, total_head, births, purchases, sales, losses) VALUES ($1,$2,$3,$4,$5,$6,$7)',
        [ids.batbayar, y, t, y === 2026 ? 38 : 30, y === 2026 ? 6 : 4, y === 2026 ? 24 : 20, y === 2026 ? 9 : 7]);

    for (const [tag, sp, breed, sex, [n, u], purpose, status, pub, weights, vx] of ANIMALS) {
      const a = (await c.query(`INSERT INTO animals (herder_id, tag, species_code, breed, sex, purpose, birth_date, status, is_public, care_notes)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'Туршилтын тэмдэглэл.') RETURNING id`, [ids.batbayar, tag, sp, breed, sex, purpose, ago(n, u), status, pub])).rows[0].id;
      for (const [m, kg] of weights) await c.query('INSERT INTO animal_weights (animal_id, recorded_on, weight_kg) VALUES ($1,$2,$3)', [a, day(M[m]), kg]);
      if (vx) { // state: 'vet' = done and vet-verified, 'done' = done (herder entry), 'due' = not given yet (upcoming or overdue by date)
        const [vac, d, state] = vx, given = state !== 'due';
        await c.query('INSERT INTO vaccinations (animal_id, vaccine, due_on, administered_on, verified_by_vet, verified_by) VALUES ($1,$2,$3,$4,$5,$6)',
          [a, vac, given ? null : d, given ? d : null, state === 'vet', state === 'vet' ? 'Малын эмч Р. Энхтуяа' : null]);
      }
    }
    for (const [h, name, cat, sp, price, unit, qty, desc, pick, del] of PRODUCTS)
      await c.query(`INSERT INTO products (herder_id, species_code, name, category, description, price_mnt, unit, quantity_available, pickup_available, delivery_available)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, [ids[h], sp, name, cat, desc, price, unit, qty, pick, del]);

    const p = (await c.query("SELECT id, price_mnt, name FROM products WHERE name = 'Аарц, ааруул'")).rows[0];
    const o = (await c.query("INSERT INTO orders (customer_id, herder_id, fulfilment, total_mnt) VALUES ($1,$2,'delivery',$3) RETURNING id", [cust, ids.batbayar, p.price_mnt * 2])).rows[0];
    await c.query('INSERT INTO order_items (order_id, product_id, product_name, unit_price_mnt, quantity) VALUES ($1,$2,$3,$4,2)', [o.id, p.id, p.name, p.price_mnt]);
    await c.query('UPDATE products SET quantity_available = quantity_available - 2 WHERE id = $1', [p.id]);
    await c.query("INSERT INTO reviews (herder_id, customer_id, rating, comment) VALUES ($1,$2,5,'Ааруул нь эмээгийн минь хийдэг шиг амттай.')", [ids.batbayar, cust]);
  });
  console.log(`Seeded. Sign in as customer@example.mn or batbayar@example.mn with the SEED_PASSWORD.`);
}
main().catch((e) => { console.error(e.message); process.exit(1); }).finally(() => pool.end());
