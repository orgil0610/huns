const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { HttpError } = require('../utils/httpError');

const sign = (user) => jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

function auth(req, _res, next) {
  const m = /^Bearer (.+)$/.exec(req.headers.authorization || '');
  if (!m) return next(new HttpError(401, 'Үргэлжлүүлэхийн тулд нэвтэрнэ үү.'));
  try {
    const p = jwt.verify(m[1], env.jwtSecret);
    req.user = { id: p.sub, role: p.role };
    next();
  } catch { next(new HttpError(401, 'Нэвтрэлтийн хугацаа дууссан. Дахин нэвтэрнэ үү.')); }
}
const requireRole = (role) => [auth, (req, _res, next) =>
  req.user.role === role ? next() : next(new HttpError(403, `Энэ үйлдэл зөвхөн ${role === 'herder' ? 'малчин' : 'худалдан авагч'} хэрэглэгчид зориулагдсан.`))];

module.exports = { sign, auth, requireRole };
