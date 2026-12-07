const { query } = require('../config/db');
exports.all = async () => (await query('SELECT * FROM species ORDER BY sort_order')).rows;
