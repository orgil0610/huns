// Limits how often something may be tried. Where the counters live depends on the platform.
const { platform } = require('../platform');
const { HttpError } = require('../utils/httpError');

const limit = ({ name, windowMs, max, by }) => async (req, res, next) => {
  try {
    if (await platform().rateLimit({ name, key: by(req), windowMs, max })) return next();
    res.set('Retry-After', '60');
    next(new HttpError(429, 'Хэт олон оролдлого хийлээ. Хэдэн минутын дараа дахин оролдоно уу.'));
  } catch (err) { next(err); }
};

const QUARTER_HOUR = 15 * 60 * 1000;
const byVisitor = (req) => platform().visitor(req);
const byEmail = (req) => String(req.body?.email ?? '').trim().toLowerCase();

// Sign-in is limited per visitor and per account: changing address does not give more guesses for one password.
const limitLogin = [
  limit({ name: 'login', windowMs: QUARTER_HOUR, max: 20, by: byVisitor }),
  limit({ name: 'login-email', windowMs: QUARTER_HOUR, max: 20, by: byEmail }),
];
const limitRegister = limit({ name: 'register', windowMs: QUARTER_HOUR, max: 20, by: byVisitor });

// Everything a signed-in user saves: plenty for a person, too slow for a script that wants to fill the site.
const countWrite = limit({ name: 'write', windowMs: 60 * 1000, max: 60, by: (req) => req.user.id });
const limitWrites = (req, res, next) => (req.method === 'GET' || req.method === 'HEAD' ? next() : countWrite(req, res, next));

module.exports = { limitLogin, limitRegister, limitWrites };
