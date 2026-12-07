const { query } = require('../config/db');

const COLS = `p.id, p.name, p.category, p.species_code, p.description, p.price_mnt, p.unit, p.quantity_available,
  p.produced_on, p.pickup_available, p.delivery_available, p.image_url, p.is_active,
  h.slug AS herder_slug, h.display_name AS herder_name, h.province`;
const JOIN = 'FROM products p JOIN herder_profiles h ON h.user_id = p.herder_id';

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
  return (await query(`SELECT ${COLS} ${JOIN} WHERE ${w.join(' AND ')} ORDER BY ${order}`, p)).rows;
};

exports.get = async (id) => (await query(`SELECT ${COLS} ${JOIN} WHERE p.id = $1 AND p.is_active`, [id])).rows[0];
exports.listForHerder = async (herderId) => (await query(`SELECT ${COLS} ${JOIN} WHERE p.herder_id = $1 ORDER BY p.created_at DESC`, [herderId])).rows;

exports.create = async (herderId, f) => (await query(
  `INSERT INTO products (herder_id, species_code, name, category, description, price_mnt, unit, quantity_available,
    produced_on, pickup_available, delivery_available, image_url)
   VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
  [herderId, f.speciesCode, f.name, f.category, f.description, f.priceMnt, f.unit, f.quantityAvailable,
   f.producedOn, f.pickupAvailable, f.deliveryAvailable, f.imageUrl])).rows[0];

exports.update = async (id, herderId, f) => (await query(
  `UPDATE products SET name = COALESCE($3, name), description = COALESCE($4, description), price_mnt = COALESCE($5, price_mnt),
   quantity_available = COALESCE($6, quantity_available), pickup_available = COALESCE($7, pickup_available),
   delivery_available = COALESCE($8, delivery_available), is_active = COALESCE($9, is_active)
   WHERE id = $1 AND herder_id = $2 RETURNING id`,
  [id, herderId, f.name, f.description, f.priceMnt, f.quantityAvailable, f.pickupAvailable, f.deliveryAvailable, f.isActive])).rows[0];
