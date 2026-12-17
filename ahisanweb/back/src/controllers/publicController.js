const species = require('../models/species');
const herders = require('../models/herders');
const animals = require('../models/animals');
const products = require('../models/products');
const { notFound } = require('../utils/httpError');
const v = require('../utils/validate');

const codes = ['horse', 'cattle', 'camel', 'sheep', 'goat'];
const pick = (q, k, list) => v.oneOf(q[k], k, list, { optional: true }) || undefined;

exports.species = async (_req, res) => res.json({ species: await species.all() });

exports.herders = async (req, res) =>
  res.json({ herders: await herders.list({ province: req.query.province, species: pick(req.query, 'species', codes) }) });

exports.herder = async (req, res) => {
  const h = await herders.getBySlug(req.params.slug);
  if (!h) throw notFound('Малчин олдсонгүй.');
  res.json({ herder: h });
};

// Public animals (is_public only). Live animals for sale: ?forSale=true. Products are a separate endpoint.
exports.animals = async (req, res) => {
  const q = req.query;
  res.json({ animals: await animals.listPublic({ species: pick(q, 'species', codes), forSale: q.forSale, stage: q.stage, herder: q.herder }) });
};
exports.animal = async (req, res) => {
  const a = await animals.getDetail(v.uuid(req.params.id), { publicOnly: true });
  if (!a) throw notFound('Мал олдсонгүй.');
  res.json({ animal: a });
};

exports.products = async (req, res) => {
  const q = req.query;
  res.json({ products: await products.list({
    category: pick(q, 'category', ['dairy', 'meat', 'wool', 'cashmere', 'other']), species: pick(q, 'species', codes),
        // A half-typed or zero price filter is ignored instead of failing the whole page.
    herder: q.herder, province: q.province, maxPrice: /^\d+$/.test(q.maxPrice || '') && Number(q.maxPrice) > 0 ? Math.min(Number(q.maxPrice), 2147483647) : undefined,
    inStock: q.inStock, q: q.q ? v.str(q.q, 'q', { max: 60 }) : undefined, sort: pick(q, 'sort', ['newest', 'price_asc']) }) });
};
exports.product = async (req, res) => {
  const p = await products.get(v.uuid(req.params.id));
  if (!p) throw notFound('Бүтээгдэхүүн олдсонгүй.');
  res.json({ product: p });
};
