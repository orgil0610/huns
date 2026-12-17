const { query } = require('../config/db');
const { CARD } = require('./products');

exports.listFavorites = async (customerId) => (await query(
  `SELECT h.user_id AS id, h.slug, h.display_name, h.province FROM favorites f
   JOIN herder_profiles h ON h.user_id = f.herder_id WHERE f.customer_id = $1 ORDER BY f.created_at DESC`, [customerId])).rows;
exports.addFavorite = async (customerId, herderId) =>
  query('INSERT INTO favorites (customer_id, herder_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [customerId, herderId]);
exports.removeFavorite = async (customerId, herderId) =>
  query('DELETE FROM favorites WHERE customer_id = $1 AND herder_id = $2', [customerId, herderId]);

// Only customers who received an order from this herder can review them.
exports.hasOrdered = async (customerId, herderId) =>
  (await query("SELECT 1 FROM orders WHERE customer_id = $1 AND herder_id = $2 AND status = 'completed' LIMIT 1", [customerId, herderId])).rowCount > 0;
exports.upsertReview = async (customerId, herderId, rating, comment) => (await query(
  `INSERT INTO reviews (herder_id, customer_id, rating, comment) VALUES ($1,$2,$3,$4)
   ON CONFLICT (herder_id, customer_id) DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment RETURNING *`,
  [herderId, customerId, rating, comment])).rows[0];

// Favorite products (heart on product cards)
exports.listFavoriteProducts = async (customerId) => (await query(
  `SELECT ${CARD.COLS} ${CARD.JOIN} JOIN favorite_products f ON f.product_id = p.id
   WHERE f.customer_id = $1 AND p.is_active ORDER BY f.created_at DESC, p.id`, [customerId])).rows;
exports.addFavoriteProduct = async (customerId, productId) =>
  query('INSERT INTO favorite_products (customer_id, product_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [customerId, productId]);
exports.removeFavoriteProduct = async (customerId, productId) =>
  query('DELETE FROM favorite_products WHERE customer_id = $1 AND product_id = $2', [customerId, productId]);
