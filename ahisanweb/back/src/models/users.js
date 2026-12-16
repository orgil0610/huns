const { query } = require('../config/db');
const cols = 'id, role, email, full_name, avatar_url, created_at';
exports.findByEmail = async (email) =>
  (await query('SELECT id, role, email, full_name, avatar_url, password_hash FROM users WHERE lower(email) = lower($1)', [email])).rows[0];
exports.findById = async (id) => (await query(`SELECT ${cols} FROM users WHERE id = $1`, [id])).rows[0];
exports.create = async (c, { role, email, passwordHash, fullName }) =>
  (await c.query(`INSERT INTO users (role, email, password_hash, full_name) VALUES ($1,$2,$3,$4) RETURNING ${cols}`,
    [role, email, passwordHash, fullName])).rows[0];
// Returns the previous picture so its file can be removed.
exports.setAvatar = async (id, url) => (await query(
  `UPDATE users u SET avatar_url = $2, updated_at = now() FROM (SELECT avatar_url FROM users WHERE id = $1) old
   WHERE u.id = $1 RETURNING old.avatar_url AS previous`, [id, url])).rows[0];
