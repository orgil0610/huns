const herders = require('../models/herders');
const animals = require('../models/animals');
const vax = require('../models/vaccinations');
const products = require('../models/products');
const orders = require('../models/orders');
const insights = require('../models/insights');
const orderService = require('../services/orderService');
const { notFound, bad, HttpError } = require('../utils/httpError');
const v = require('../utils/validate');
const { saveImage, removeImage, removeImages } = require('../utils/upload');

const codes = ['horse', 'cattle', 'camel', 'sheep', 'goat'];
const own = async (req) => {
  const id = v.uuid(req.params.id);
  if (!(await animals.owns(id, req.user.id))) throw notFound('Мал олдсонгүй.');
  return id;
};
// "age" from the form (value + years/months) becomes a birth date stored in the database.
function birthFromAge(age) {
  const n = v.int(age?.value, 'age', { min: 0, max: 40 });
  const unit = v.oneOf(age?.unit, 'age unit', ['y', 'm']);
  const d = new Date();
  unit === 'y' ? d.setFullYear(d.getFullYear() - n) : d.setMonth(d.getMonth() - n);
  return d.toISOString().slice(0, 10);
}

exports.dashboard = async (req, res) => res.json(await insights.dashboard(req.user.id));
exports.insights = async (req, res) => res.json(await insights.insights(req.user.id));

exports.listAnimals = async (req, res) => {
  const q = req.query;
  res.json({ animals: await animals.listForHerder(req.user.id, {
    species: v.oneOf(q.species, 'species', codes, { optional: true }) || undefined, stage: q.stage, sex: q.sex, breed: q.breed,
    vaccination: v.oneOf(q.vaccination, 'vaccination', ['up_to_date', 'upcoming', 'overdue', 'no_record'], { optional: true }) || undefined,
    forSale: q.forSale, breeding: q.breeding, recent: q.recent }) });
};
exports.getAnimal = async (req, res) => {
  const a = await animals.getDetail(v.uuid(req.params.id), { herderId: req.user.id });
  if (!a) throw notFound('Мал олдсонгүй.');
  res.json({ animal: a });
};
exports.createAnimal = async (req, res) => {
  const b = req.body || {};
  const id = await animals.create(req.user.id, {
    tag: v.str(b.tag, 'tag', { max: 7 }).toUpperCase(),
    speciesCode: v.oneOf(b.speciesCode, 'speciesCode', codes),
    breed: v.str(b.breed, 'breed', { max: 80 }), sex: v.str(b.sex, 'sex', { max: 20 }), purpose: v.str(b.purpose, 'purpose', { max: 20 }),
    birthDate: birthFromAge(b.age), weightKg: v.num(b.weightKg, 'weightKg', { min: 0.1, max: 1500 }),
    careNotes: v.str(b.careNotes, 'careNotes', { optional: true, max: 1000 }) || '', productionNote: v.str(b.productionNote, 'productionNote', { optional: true, max: 200 }),
  }).catch((e) => { throw e.code === '23505' ? new HttpError(409, 'Энэ код аль хэдийн ашиглагдсан байна.') : e; });
  res.status(201).json({ id });
};
exports.updateAnimal = async (req, res) => {
  const b = req.body || {};
  const r = await animals.update(v.uuid(req.params.id), req.user.id, {
    status: v.oneOf(b.status, 'status', ['healthy', 'vaccinated', 'for_sale', 'sold'], { optional: true }),
    isPublic: v.bool(b.isPublic, 'isPublic', { optional: true }), careNotes: v.str(b.careNotes, 'careNotes', { optional: true, max: 1000 }),
    productionNote: v.str(b.productionNote, 'productionNote', { optional: true, max: 200 }), purpose: v.str(b.purpose, 'purpose', { optional: true, max: 20 }) });
  if (!r) throw notFound('Мал олдсонгүй.');
  res.json({ id: r.id });
};
exports.addWeight = async (req, res) => {
  const id = await own(req);
  res.status(201).json({ weight: await animals.addWeight(id, { recordedOn: v.date(req.body?.recordedOn, 'recordedOn'), weightKg: v.num(req.body?.weightKg, 'weightKg', { min: 0.1, max: 1500 }) }) });
};
// A photo arrives either as an uploaded image (dataUrl, from the herder's phone or computer) or as a web link (url).
// It is recorded like a weigh-in: a date plus an optional note. The newest photo becomes the animal's card picture.
exports.addPhoto = async (req, res) => {
  const id = await own(req), b = req.body || {};
  const takenOn = v.date(b.takenOn, 'takenOn', { optional: true }) || new Date().toISOString().slice(0, 10);
  const caption = v.str(b.caption, 'caption', { optional: true, max: 200 });
  let url;
  if (b.dataUrl) url = await saveImage(b.dataUrl, 'animals');
  else {
    url = v.str(b.url, 'url', { max: 500 });
    if (!/^https?:\/\//i.test(url)) throw bad('Зургийн холбоос http:// эсвэл https://-ээр эхлэх ёстой.');
  }
  try {
    res.status(201).json({ photo: await animals.addPhoto(id, { url, takenOn, caption }) });
  } catch (e) { await removeImage(url); throw e; } // do not keep a file nobody points to
};
exports.deletePhoto = async (req, res) => {
  const id = await own(req);
  const r = await animals.deletePhoto(id, v.uuid(req.params.photoId, 'photoId'));
  if (!r) throw notFound('Зураг олдсонгүй.');
  await removeImage(r.url);
  res.status(204).end();
};

exports.listVaccinations = async (req, res) => res.json({ vaccinations: await vax.listForHerder(req.user.id) });
exports.addVaccination = async (req, res) => {
  const id = await own(req), b = req.body || {};
  const administeredOn = v.date(b.administeredOn, 'administeredOn', { optional: true });
  const dueOn = v.date(b.dueOn, 'dueOn', { optional: true });
  if (!dueOn && !administeredOn) throw bad('Товлосон огноо эсвэл хийсэн огноог оруулна уу.');
  res.status(201).json({ vaccination: await vax.create(id, {
    vaccine: v.str(b.vaccine, 'vaccine', { max: 100 }), dueOn, administeredOn,
    verifiedByVet: false, verifiedBy: null }) }); // vet verification is set by an authorised reviewer, never by the herder
};
// One vaccine for many selected animals. Vet verification is never set here (see addVaccination).
exports.bulkVaccinate = async (req, res) => {
  const b = req.body || {};
  if (!Array.isArray(b.animalIds) || b.animalIds.length < 1 || b.animalIds.length > 200) throw bad('1-200 мал сонгоно уу.');
  const animalIds = [...new Set(b.animalIds.map((x) => v.uuid(x, 'animalIds')))];
  const administeredOn = v.date(b.administeredOn, 'administeredOn', { optional: true });
  const dueOn = v.date(b.dueOn, 'dueOn', { optional: true });
  if (!dueOn && !administeredOn) throw bad('Хийсэн огноо эсвэл товлосон огноог оруулна уу.');
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  if (administeredOn && administeredOn > tomorrow) throw bad('Хийсэн огноо ирээдүйд байж болохгүй. Товлохын тулд “Товлох”-ыг сонгоно уу.');
  const r = await vax.createMany(req.user.id, animalIds, { vaccine: v.str(b.vaccine, 'vaccine', { max: 100 }), dueOn, administeredOn });
  if (!r) throw notFound('Зарим мал олдсонгүй.');
  res.status(201).json(r);
};
exports.completeVaccination = async (req, res) => {
  const r = await vax.markDone(v.uuid(req.params.id), req.user.id, { administeredOn: v.date(req.body?.administeredOn, 'administeredOn'), verifiedByVet: false, verifiedBy: null });
  if (!r) throw notFound('Вакцины бүртгэл олдсонгүй.');
  res.json({ vaccination: r });
};

exports.listProducts = async (req, res) => res.json({ products: await products.listForHerder(req.user.id) });
// Photos arrive as a list: uploaded images (data URLs) or web links. The first one becomes the cover.
// Files are written first; if anything later fails they are removed again so no orphan files stay behind.
async function saveProductImages(list, already = 0) {
  if (list === undefined || list === null) return [];
  if (!Array.isArray(list)) throw bad('images жагсаалт байх ёстой.');
  if (already + list.length > products.MAX_IMAGES) throw bad(`Нэг бүтээгдэхүүнд хамгийн ихдээ ${products.MAX_IMAGES} зураг оруулна.`);
  const saved = [];
  try {
    for (const item of list) {
      if (typeof item === 'string' && item.startsWith('data:')) saved.push(await saveImage(item, 'products'));
      else {
        const url = v.str(item, 'images', { max: 500 });
        if (!/^https?:\/\//i.test(url)) throw bad('Зургийн холбоос http:// эсвэл https://-ээр эхлэх ёстой.');
        saved.push(url);
      }
    }
  } catch (e) { await removeImages(saved); throw e; }
  return saved;
}
const ownProduct = async (req) => {
  const id = v.uuid(req.params.id);
  if (!(await products.owns(id, req.user.id))) throw notFound('Бүтээгдэхүүн олдсонгүй.');
  return id;
};

exports.createProduct = async (req, res) => {
  const b = req.body || {};
  const f = {
    name: v.str(b.name, 'name', { max: 120 }), category: v.oneOf(b.category, 'category', ['dairy', 'meat', 'wool', 'cashmere', 'other']),
    speciesCode: v.oneOf(b.speciesCode, 'speciesCode', codes, { optional: true }), description: v.str(b.description, 'description', { optional: true, max: 2000 }) || '',
    priceMnt: v.int(b.priceMnt, 'priceMnt', { min: 1 }), unit: v.str(b.unit, 'unit', { max: 40 }), quantityAvailable: v.int(b.quantityAvailable, 'quantityAvailable', { min: 0 }),
    producedOn: v.date(b.producedOn, 'producedOn', { optional: true }), pickupAvailable: v.bool(b.pickupAvailable, 'pickupAvailable', { optional: true }) ?? true,
    deliveryAvailable: v.bool(b.deliveryAvailable, 'deliveryAvailable', { optional: true }) ?? false };
  if (!f.pickupAvailable && !f.deliveryAvailable) throw bad('Очиж авах эсвэл хүргэлтийн аль нэгийг сонгоно уу.');
  const list = b.images ?? (b.imageUrl ? [b.imageUrl] : []); // imageUrl: older clients sent one link
  const urls = await saveProductImages(list);
  try {
    const r = await products.create(req.user.id, f, urls);
    res.status(201).json({ id: r.id });
  } catch (e) { await removeImages(urls); throw e; }
};
exports.deleteProduct = async (req, res) => {
  const urls = await products.remove(v.uuid(req.params.id), req.user.id);
  if (!urls) throw notFound('Бүтээгдэхүүн олдсонгүй.');
  await removeImages(urls);
  res.status(204).end();
};
exports.addProductImages = async (req, res) => {
  const id = await ownProduct(req);
  const list = req.body?.images;
  if (!Array.isArray(list) || list.length < 1) throw bad('Дор хаяж нэг зураг сонгоно уу.');
  const urls = await saveProductImages(list, await products.imageCount(id));
  try {
    res.status(201).json({ images: await products.addImages(id, urls) });
  } catch (e) { await removeImages(urls); throw e; }
};
exports.deleteProductImage = async (req, res) => {
  const id = await ownProduct(req);
  const r = await products.deleteImage(id, v.uuid(req.params.imageId, 'imageId'));
  if (!r) throw notFound('Зураг олдсонгүй.');
  await removeImage(r.url);
  res.status(204).end();
};
exports.setProductCover = async (req, res) => {
  const id = await ownProduct(req);
  if (!(await products.setCover(id, v.uuid(req.params.imageId, 'imageId')))) throw notFound('Зураг олдсонгүй.');
  res.json({ ok: true });
};
exports.updateProduct = async (req, res) => {
  const b = req.body || {};
  const r = await products.update(v.uuid(req.params.id), req.user.id, {
    name: v.str(b.name, 'name', { optional: true, max: 120 }), description: v.str(b.description, 'description', { optional: true, max: 2000 }),
    priceMnt: v.int(b.priceMnt, 'priceMnt', { min: 1, optional: true }), quantityAvailable: v.int(b.quantityAvailable, 'quantityAvailable', { min: 0, optional: true }),
    pickupAvailable: v.bool(b.pickupAvailable, 'pickupAvailable', { optional: true }), deliveryAvailable: v.bool(b.deliveryAvailable, 'deliveryAvailable', { optional: true }),
    isActive: v.bool(b.isActive, 'isActive', { optional: true }) });
  if (!r) throw notFound('Бүтээгдэхүүн олдсонгүй.');
  res.json({ id: r.id });
};

exports.listOrders = async (req, res) => res.json({ orders: await orders.listForHerder(req.user.id) });
exports.advanceOrder = async (req, res) => res.json({ order: await orderService.advance(v.uuid(req.params.id), req.user.id) });

exports.getProfile = async (req, res) => res.json({ profile: await herders.getOwn(req.user.id), herd: await herders.herdCounts(req.user.id) });
exports.updateProfile = async (req, res) => {
  const b = req.body || {};
  res.json({ profile: await herders.updateProfile(req.user.id, {
    displayName: v.str(b.displayName, 'displayName', { optional: true, max: 120 }), story: v.str(b.story, 'story', { optional: true, max: 2000 }),
    province: v.str(b.province, 'province', { optional: true, max: 80 }), soum: v.str(b.soum, 'soum', { optional: true, max: 80 }),
    bag: v.str(b.bag, 'bag', { optional: true, max: 80 }), phone: v.str(b.phone, 'phone', { optional: true, max: 30 }) }) });
};
exports.setHerdCount = async (req, res) =>
  res.json({ herdCount: await herders.setHerdCount(req.user.id, v.oneOf(req.params.species, 'species', codes), v.int(req.body?.headCount, 'headCount', { min: 0, max: 1000000 })) });
exports.setYearly = async (req, res) => {
  const b = req.body || {}, n = (k) => v.int(b[k], k, { min: 0, max: 1000000 });
  res.json({ year: await herders.setYearly(req.user.id, { year: v.int(b.year, 'year', { min: 1990, max: 2100 }), totalHead: n('totalHead'), births: n('births'), purchases: n('purchases'), sales: n('sales'), losses: n('losses') }) });
};
