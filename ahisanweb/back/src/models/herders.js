const { query } = require('../config/db');

const RATING = `(SELECT ROUND(AVG(rating)::numeric, 1) FROM reviews r WHERE r.herder_id = h.user_id) AS rating,
                (SELECT count(*)::int FROM reviews r WHERE r.herder_id = h.user_id) AS review_count`;
const VERIFIED = `EXISTS (SELECT 1 FROM animals a JOIN vaccinations v ON v.animal_id = a.id
                  WHERE a.herder_id = h.user_id AND v.verified_by_vet) AS has_vet_records`;

// Keeps one account from filling the site. Locks the herder's row, so parallel requests are counted one after another.
exports.MAX = { animals: 2000, products: 200, photosPerAnimal: 40 };
exports.lock = (c, herderId) => c.query('SELECT 1 FROM herder_profiles WHERE user_id = $1 FOR UPDATE', [herderId]);

exports.createProfile = async (c, { userId, slug, displayName, province, soum, bag }) =>
  (await c.query(`INSERT INTO herder_profiles (user_id, slug, display_name, province, soum, bag)
                  VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`, [userId, slug, displayName, province, soum, bag])).rows[0];

exports.list = async ({ province, species }) => {
  const p = [], w = [];
  if (province) { p.push(province); w.push(`h.province = $${p.length}`); }
  if (species) { p.push(species); w.push(`EXISTS (SELECT 1 FROM herd_counts c WHERE c.herder_id = h.user_id AND c.species_code = $${p.length} AND c.head_count > 0)`); }
  return (await query(`SELECT h.user_id AS id, h.slug, h.display_name, h.province, h.soum, h.bag, u.avatar_url AS photo_url, ${RATING}, ${VERIFIED},
      (SELECT count(*)::int FROM products p WHERE p.herder_id = h.user_id AND p.is_active) AS product_count,
      ARRAY(SELECT c.species_code FROM herd_counts c JOIN species s ON s.code = c.species_code
            WHERE c.herder_id = h.user_id AND c.head_count > 0 ORDER BY s.sort_order) AS species
    FROM herder_profiles h JOIN users u ON u.id = h.user_id ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY h.display_name`, p)).rows;
};

exports.getBySlug = async (slug) => {
  const h = (await query(`SELECT h.user_id AS id, h.slug, h.display_name, h.province, h.soum, h.bag, h.story, u.avatar_url AS photo_url, ${RATING}, ${VERIFIED}
    FROM herder_profiles h JOIN users u ON u.id = h.user_id WHERE h.slug = $1`, [slug])).rows[0];
  if (!h) return null;
  const [herd, reviews] = await Promise.all([
    query('SELECT species_code, head_count FROM herd_counts WHERE herder_id = $1 AND head_count > 0', [h.id]),
    query(`SELECT r.rating, r.comment, r.created_at, u.full_name AS customer_name FROM reviews r
           JOIN users u ON u.id = r.customer_id WHERE r.herder_id = $1 ORDER BY r.created_at DESC LIMIT 50`, [h.id]),
  ]);
  return { ...h, herd: herd.rows, reviews: reviews.rows };
};

exports.getOwn = async (id) => (await query(
  'SELECT h.*, u.avatar_url FROM herder_profiles h JOIN users u ON u.id = h.user_id WHERE h.user_id = $1', [id])).rows[0];

exports.updateProfile = async (id, f) =>
  (await query(`UPDATE herder_profiles SET display_name = COALESCE($2, display_name), story = COALESCE($3, story),
    province = COALESCE($4, province), soum = COALESCE($5, soum), bag = COALESCE($6, bag), phone = COALESCE($7, phone)
    WHERE user_id = $1 RETURNING *`, [id, f.displayName, f.story, f.province, f.soum, f.bag, f.phone])).rows[0];

exports.herdCounts = async (id) => (await query(
  `SELECT s.code AS species_code, s.mongolian_name, s.english_name, COALESCE(c.head_count, 0) AS head_count
   FROM species s LEFT JOIN herd_counts c ON c.species_code = s.code AND c.herder_id = $1 ORDER BY s.sort_order`, [id])).rows;

exports.setHerdCount = async (id, species, n) => (await query(
  `INSERT INTO herd_counts (herder_id, species_code, head_count) VALUES ($1,$2,$3)
   ON CONFLICT (herder_id, species_code) DO UPDATE SET head_count = EXCLUDED.head_count RETURNING *`, [id, species, n])).rows[0];

exports.setYearly = async (id, y) => (await query(
  `INSERT INTO herd_yearly (herder_id, year, total_head, births, purchases, sales, losses) VALUES ($1,$2,$3,$4,$5,$6,$7)
   ON CONFLICT (herder_id, year) DO UPDATE SET total_head = EXCLUDED.total_head, births = EXCLUDED.births,
   purchases = EXCLUDED.purchases, sales = EXCLUDED.sales, losses = EXCLUDED.losses RETURNING *`,
  [id, y.year, y.totalHead, y.births, y.purchases, y.sales, y.losses])).rows[0];
