const { query, tx } = require('../config/db');
const herders = require('./herders');
const { bad } = require('../utils/httpError');

// Cover = the first photo (lowest position). Older rows may still only have products.image_url.
const COVER = `COALESCE((SELECT pi.url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.position, pi.created_at LIMIT 1), p.image_url)`;
const COLS = `p.id, p.name, p.category, p.species_code, p.description, p.price_mnt, p.unit, p.quantity_available,
  p.produced_on, p.pickup_available, p.delivery_available, ${COVER} AS image_url,
  (SELECT count(*)::int FROM product_images pi WHERE pi.product_id = p.id) AS image_count, p.is_active,
  h.slug AS herder_slug, h.display_name AS herder_name, h.province`;
const JOIN = 'FROM products p JOIN herder_profiles h ON h.user_id = p.herder_id';
const IMAGES = `COALESCE((SELECT json_agg(json_build_object('id', pi.id, 'url', pi.url) ORDER BY pi.position, pi.created_at)
  FROM product_images pi WHERE pi.product_id = p.id), '[]'::json) AS images`;

exports.MAX_IMAGES = 8;
exports.CARD = { COLS, JOIN }; // the fields every product card needs

exports.list = async (f) => {
  const p = [], w = ['p.is_active'];
  const add = (sql, v) => { p.push(v); w.push(sql.replace('?', '$' + p.length)); };
  if (f.category) add('p.category = ?', f.category);
  if (f.species) add('p.species_code = ?', f.species);
  if (f.herder) add('h.slug = ?', f.herder);
  if (f.province) add('h.province = ?', f.province);
  if (f.maxPrice) add('p.price_mnt <= ?', f.maxPrice);
  if (f.inStock === 'true') w.push('p.quantity_available > 0');
  if (f.q) add('p.name ILIKE ?', `%${f.q.replace(/[%_\\]/g, '\\$&')}%`);
  const order = f.sort === 'price_asc' ? 'p.price_mnt ASC' : 'p.created_at DESC';
  return (await query(`SELECT ${COLS} ${JOIN} WHERE ${w.join(' AND ')} ORDER BY ${order}, p.id LIMIT 200`, p)).rows;
};

// Product page: all photos in order, cover first.
exports.get = async (id) => (await query(`SELECT ${COLS}, ${IMAGES} ${JOIN} WHERE p.id = $1 AND p.is_active`, [id])).rows[0];
exports.listForHerder = async (herderId) =>
  (await query(`SELECT ${COLS}, ${IMAGES} ${JOIN} WHERE p.herder_id = $1 ORDER BY p.created_at DESC`, [herderId])).rows;

// Product and its photos are saved together: if one fails, nothing is kept.
exports.create = async (herderId, f, imageUrls = []) => tx(async (c) => {
  await herders.lock(c, herderId);
  const n = (await c.query('SELECT count(*)::int AS n FROM products WHERE herder_id = $1', [herderId])).rows[0].n;
  if (n >= herders.MAX.products) throw bad(`Нэг малчин ${herders.MAX.products} хүртэл бүтээгдэхүүн зарлана.`);
  const row = (await c.query(
    `INSERT INTO products (herder_id, species_code, name, category, description, price_mnt, unit, quantity_available,
      produced_on, pickup_available, delivery_available)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
    [herderId, f.speciesCode, f.name, f.category, f.description, f.priceMnt, f.unit, f.quantityAvailable,
     f.producedOn, f.pickupAvailable, f.deliveryAvailable])).rows[0];
  for (const [i, url] of imageUrls.entries())
    await c.query('INSERT INTO product_images (product_id, url, position) VALUES ($1,$2,$3)', [row.id, url, i]);
  return row;
});

exports.update = async (id, herderId, f) => (await query(
  `UPDATE products SET name = COALESCE($3, name), description = COALESCE($4, description), price_mnt = COALESCE($5, price_mnt),
   quantity_available = COALESCE($6, quantity_available), pickup_available = COALESCE($7, pickup_available),
   delivery_available = COALESCE($8, delivery_available), is_active = COALESCE($9, is_active)
   WHERE id = $1 AND herder_id = $2 RETURNING id`,
  [id, herderId, f.name, f.description, f.priceMnt, f.quantityAvailable, f.pickupAvailable, f.deliveryAvailable, f.isActive])).rows[0];

exports.owns = async (id, herderId) => (await query('SELECT 1 FROM products WHERE id = $1 AND herder_id = $2', [id, herderId])).rowCount > 0;
exports.imageCount = async (id) => (await query('SELECT count(*)::int AS n FROM product_images WHERE product_id = $1', [id])).rows[0].n;

// Deletes the product (photos and favorites go with it; past orders keep their copied name and price).
// Returns the photo files to remove from disk, or null when the product is not this herder's.
exports.remove = async (id, herderId) => tx(async (c) => {
  const p = (await c.query('SELECT image_url FROM products WHERE id = $1 AND herder_id = $2 FOR UPDATE', [id, herderId])).rows[0];
  if (!p) return null;
  const urls = (await c.query('SELECT url FROM product_images WHERE product_id = $1', [id])).rows.map((r) => r.url);
  await c.query('DELETE FROM products WHERE id = $1', [id]);
  return p.image_url ? [...urls, p.image_url] : urls;
});

// New photos go after the existing ones.
exports.addImages = async (id, urls) => tx(async (c) => {
  await c.query('SELECT 1 FROM products WHERE id = $1 FOR UPDATE', [id]); // counts parallel uploads one after another
  const { start, n } = (await c.query('SELECT COALESCE(max(position) + 1, 0)::int AS start, count(*)::int AS n FROM product_images WHERE product_id = $1', [id])).rows[0];
  if (n + urls.length > exports.MAX_IMAGES) throw bad(`Нэг бүтээгдэхүүнд хамгийн ихдээ ${exports.MAX_IMAGES} зураг оруулна.`);
  const out = [];
  for (const [i, url] of urls.entries())
    out.push((await c.query('INSERT INTO product_images (product_id, url, position) VALUES ($1,$2,$3) RETURNING id, url', [id, url, start + i])).rows[0]);
  return out;
});
exports.deleteImage = async (id, imageId) =>
  (await query('DELETE FROM product_images WHERE id = $1 AND product_id = $2 RETURNING url', [imageId, id])).rows[0];
// Moves one photo to the front; the others keep their order behind it.
exports.setCover = async (id, imageId) => (await query(
  `WITH o AS (SELECT pi.id, row_number() OVER (ORDER BY (pi.id = $2) DESC, pi.position, pi.created_at) - 1 AS pos
              FROM product_images pi WHERE pi.product_id = $1)
   UPDATE product_images t SET position = o.pos FROM o WHERE t.id = o.id AND EXISTS (SELECT 1 FROM product_images WHERE id = $2 AND product_id = $1)
   RETURNING t.id`, [id, imageId])).rowCount > 0;
