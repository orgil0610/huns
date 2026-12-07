// Small in-memory limiter for sign-in and sign-up. Use a shared store if you run several servers.
const { HttpError } = require('../utils/httpError');
module.exports = ({ windowMs = 15 * 60 * 1000, max = 20 } = {}) => {
  const hits = new Map();
  setInterval(() => hits.clear(), windowMs).unref();
  return (req, _res, next) => {
    const n = (hits.get(req.ip) || 0) + 1;
    hits.set(req.ip, n);
    n > max ? next(new HttpError(429, 'Хэт олон оролдлого хийлээ. Хэдэн минутын дараа дахин оролдоно уу.')) : next();
  };
};
