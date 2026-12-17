const crypto = require('crypto');
const { tx } = require('../config/db');
const users = require('../models/users');
const herders = require('../models/herders');
const { hashPassword, verifyPassword } = require('../utils/password');
const { sign } = require('../middleware/auth');
const { HttpError, notFound } = require('../utils/httpError');
const v = require('../utils/validate');
const { saveImage, removeImage } = require('../utils/upload');

const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'herder';

exports.register = async (req, res) => {
  const b = req.body || {};
  const role = v.oneOf(b.role, 'role', ['herder', 'customer']);
  const email = v.str(b.email, 'email', { max: 254 }).toLowerCase();
  const password = v.str(b.password, 'password', { min: 8, max: 100 });
  const fullName = v.str(b.fullName, 'fullName', { max: 120 });
  const province = role === 'herder' ? v.str(b.province, 'province', { max: 80 }) : null;
  const passwordHash = await hashPassword(password);

  const user = await tx(async (c) => {
    const u = await users.create(c, { role, email, passwordHash, fullName });
    if (role === 'herder') {
      await herders.createProfile(c, { userId: u.id, slug: `${slugify(fullName)}-${crypto.randomBytes(2).toString('hex')}`,
        displayName: fullName, province, soum: v.str(b.soum, 'soum', { optional: true, max: 80 }), bag: v.str(b.bag, 'bag', { optional: true, max: 80 }) });
    }
    return u;
  }).catch((e) => { throw e.code === '23505' ? new HttpError(409, 'Энэ имэйлээр бүртгэл аль хэдийн үүссэн байна.') : e; });
  res.status(201).json({ token: sign(user), user });
};

exports.login = async (req, res) => {
  const email = v.str(req.body?.email, 'email', { max: 254 });
  const password = v.str(req.body?.password, 'password', { max: 100 });
  const u = await users.findByEmail(email);
  // Same message for unknown email and wrong password.
  if (!u || !(await verifyPassword(password, u.password_hash))) throw new HttpError(401, 'Имэйл эсвэл нууц үг буруу байна.');
  const { password_hash, ...user } = u;
  res.json({ token: sign(user), user });
};

exports.me = async (req, res) => {
  const u = await users.findById(req.user.id);
  if (!u) throw notFound('Бүртгэл олдсонгүй.');
  res.json({ user: u });
};

// Profile picture: an uploaded image (dataUrl). The old file is deleted after the new one is saved.
exports.setAvatar = async (req, res) => {
  const url = await saveImage(req.body?.dataUrl, 'avatars');
  let r;
  try { r = await users.setAvatar(req.user.id, url); } catch (e) { await removeImage(url); throw e; }
  if (!r) { await removeImage(url); throw notFound('Бүртгэл олдсонгүй.'); }
  if (r.previous) await removeImage(r.previous);
  res.json({ user: await users.findById(req.user.id) });
};
exports.removeAvatar = async (req, res) => {
  const r = await users.setAvatar(req.user.id, null);
  if (!r) throw notFound('Бүртгэл олдсонгүй.');
  if (r.previous) await removeImage(r.previous);
  res.json({ user: await users.findById(req.user.id) });
};
