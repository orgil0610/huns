const { query } = require('../config/db');

const ITEMS = `COALESCE((SELECT json_agg(json_build_object('product_id', i.product_id, 'name', i.product_name,
  'unit_price_mnt', i.unit_price_mnt, 'quantity', i.quantity) ORDER BY i.product_name)
  FROM order_items i WHERE i.order_id = o.id), '[]'::json) AS items`;
const COLS = `o.id, o.order_no, o.herder_id, o.fulfilment, o.status, o.total_mnt, o.created_at, h.display_name AS herder_name, h.slug AS herder_slug`;

exports.listForCustomer = async (id) => (await query(
  `SELECT ${COLS}, ${ITEMS} FROM orders o JOIN herder_profiles h ON h.user_id = o.herder_id
   WHERE o.customer_id = $1 ORDER BY o.created_at DESC`, [id])).rows;

exports.listForHerder = async (id) => (await query(
  `SELECT ${COLS}, u.full_name AS customer_name, ${ITEMS} FROM orders o
   JOIN herder_profiles h ON h.user_id = o.herder_id JOIN users u ON u.id = o.customer_id
   WHERE o.herder_id = $1 ORDER BY o.created_at DESC`, [id])).rows;
