const orders = require('../models/orders');
const social = require('../models/social');
const orderService = require('../services/orderService');
const { bad, HttpError } = require('../utils/httpError');
const v = require('../utils/validate');

exports.checkout = async (req, res) => {
  const b = req.body || {};
  if (!Array.isArray(b.items) || b.items.length < 1 || b.items.length > 50) throw bad('Сагсанд 1-50 бүтээгдэхүүн байх ёстой.');
  const items = b.items.map((i) => ({ productId: v.uuid(i?.productId, 'productId'), quantity: v.int(i?.quantity, 'quantity', { min: 1, max: 10000 }) }));
  const key = b.checkoutKey === undefined ? null : v.uuid(b.checkoutKey, 'checkoutKey');
  const created = await orderService.checkout(req.user.id, items, v.oneOf(b.fulfilment, 'fulfilment', ['pickup', 'delivery']), key);
  res.status(201).json({ orders: created, note: 'Payment is not connected yet. The herder confirms payment directly.' });
};
exports.listOrders = async (req, res) => res.json({ orders: await orders.listForCustomer(req.user.id) });

exports.listFavorites = async (req, res) => res.json({ favorites: await social.listFavorites(req.user.id) });
exports.addFavorite = async (req, res) => { await social.addFavorite(req.user.id, v.uuid(req.params.herderId, 'herderId')); res.status(204).end(); };
exports.removeFavorite = async (req, res) => { await social.removeFavorite(req.user.id, v.uuid(req.params.herderId, 'herderId')); res.status(204).end(); };

exports.review = async (req, res) => {
  const herderId = v.uuid(req.params.herderId, 'herderId');
  if (!(await social.hasOrdered(req.user.id, herderId))) throw new HttpError(403, 'Тухайн малчнаас захиалга авсны дараа үнэлгээ өгөх боломжтой.');
  const r = await social.upsertReview(req.user.id, herderId, v.int(req.body?.rating, 'rating', { min: 1, max: 5 }), v.str(req.body?.comment, 'comment', { optional: true, max: 1000 }) || '');
  res.status(201).json({ review: r });
};

exports.listFavoriteProducts = async (req, res) => res.json({ favorites: await social.listFavoriteProducts(req.user.id) });
exports.addFavoriteProduct = async (req, res) => { await social.addFavoriteProduct(req.user.id, v.uuid(req.params.productId, 'productId')); res.status(204).end(); };
exports.removeFavoriteProduct = async (req, res) => { await social.removeFavoriteProduct(req.user.id, v.uuid(req.params.productId, 'productId')); res.status(204).end(); };
