const { query } = require('../config/db');

exports.listFavorites = async (customerId) => (await query(
  `SELECT h.user_id AS id, h.slug, h.display_name, h.province FROM favorites f
   JOIN herder_profiles h ON h.user_id = f.herder_id WHERE f.customer_id = $1 ORDER BY f.created_at DESC`, [customerId])).rows;
exports.addFavorite = async (customerId, herderId) =>
  query('INSERT INTO favorites (customer_id, herder_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [customerId, herderId]);
exports.removeFavorite = async (customerId, herderId) =>
  query('DELETE FROM favorites WHERE customer_id = $1 AND herder_id = $2', [customerId, herderId]);

// Only customers who ordered from this herder can review them.
exports.hasOrdered = async (customerId, herderId) =>
  (await query('SELECT 1 FROM orders WHERE customer_id = $1 AND herder_id = $2 LIMIT 1', [customerId, herderId])).rowCount > 0;
exports.upsertReview = async (customerId, herderId, rating, comment) => (await query(
  `INSERT INTO reviews (herder_id, customer_id, rating, comment) VALUES ($1,$2,$3,$4)
   ON CONFLICT (herder_id, customer_id) DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment RETURNING *`,
  [herderId, customerId, rating, comment])).rows[0];

// Favorite products (heart on product cards)
exports.listFavoriteProducts = async (customerId) => (await query(
  `SELECT p.id, p.name, p.category, p.species_code, p.price_mnt, p.unit, p.quantity_available,
          h.slug AS herder_slug, h.display_name AS herder_name, h.province
   FROM favorite_products f
   JOIN products p ON p.id = f.product_id AND p.is_active
   JOIN herder_profiles h ON h.user_id = p.herder_id
   WHERE f.customer_id = $1 ORDER BY f.created_at DESC`, [customerId])).rows;
exports.addFavoriteProduct = async (customerId, productId) =>
  query('INSERT INTO favorite_products (customer_id, product_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [customerId, productId]);
exports.removeFavoriteProduct = async (customerId, productId) =>
  query('DELETE FROM favorite_products WHERE customer_id = $1 AND product_id = $2', [customerId, productId]);
