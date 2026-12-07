const { bad } = require('./httpError');
// Field names as users know them (messages are shown in the app).
const LABEL = { tag: 'Код', speciesCode: 'Малын төрөл', breed: 'Үүлдэр', sex: 'Хүйс', purpose: 'Зориулалт', age: 'Нас', 'age unit': 'Насны нэгж',
  weightKg: 'Жин', careNotes: 'Нэмэлт мэдээлэл', productionNote: 'Ашиг шим', status: 'Төлөв', isPublic: 'Харагдах байдал', recordedOn: 'Огноо',
  takenOn: 'Огноо', caption: 'Тайлбар', url: 'Холбоос', vaccine: 'Вакцин', dueOn: 'Товлосон огноо', administeredOn: 'Хийсэн огноо', name: 'Нэр',
  category: 'Ангилал', description: 'Тайлбар', priceMnt: 'Үнэ', unit: 'Хэмжээ', quantityAvailable: 'Тоо ширхэг', producedOn: 'Үйлдвэрлэсэн огноо',
  pickupAvailable: 'Очиж авах', deliveryAvailable: 'Хүргэлт', imageUrl: 'Зураг', displayName: 'Нэр', story: 'Түүх', province: 'Аймаг', soum: 'Сум',
  bag: 'Баг', phone: 'Утас', email: 'Имэйл', password: 'Нууц үг', fullName: 'Овог нэр', role: 'Эрх', rating: 'Үнэлгээ', comment: 'Сэтгэгдэл',
  headCount: 'Толгойн тоо', year: 'Он', quantity: 'Тоо', fulfilment: 'Хүлээн авах арга', species: 'Малын төрөл', id: 'ID', photoId: 'Зураг', animalIds: 'Мал' };
const L = (n) => LABEL[n] || n;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const present = (v) => v !== undefined && v !== null && v !== '';

const str = (v, name, { min = 1, max = 200, optional = false } = {}) => {
  if (!present(v)) { if (optional) return null; throw bad(`${L(name)} заавал шаардлагатай.`); }
  if (typeof v !== 'string') throw bad(`${L(name)} текст байх ёстой.`);
  const s = v.trim();
  if (s.length < min || s.length > max) throw bad(`${L(name)} ${min}-${max} тэмдэгт байх ёстой.`);
  return s;
};
const int = (v, name, { min = 0, max = 2147483647, optional = false } = {}) => {
  if (!present(v)) { if (optional) return null; throw bad(`${L(name)} заавал шаардлагатай.`); }
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw bad(`${L(name)} ${min}-${max} хооронд бүхэл тоо байх ёстой.`);
  return n;
};
const num = (v, name, { min = 0, max = 1e9, optional = false } = {}) => {
  if (!present(v)) { if (optional) return null; throw bad(`${L(name)} заавал шаардлагатай.`); }
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) throw bad(`${L(name)} ${min}-${max} хооронд тоо байх ёстой.`);
  return n;
};
const oneOf = (v, name, list, { optional = false } = {}) => {
  if (!present(v)) { if (optional) return null; throw bad(`${L(name)} заавал шаардлагатай.`); }
  if (!list.includes(v)) throw bad(`${L(name)} дараахын нэг байх ёстой: ${list.join(', ')}.`);
  return v;
};
const uuid = (v, name = 'id') => { if (typeof v !== 'string' || !UUID.test(v)) throw bad(`${L(name)} буруу байна.`); return v; };
const date = (v, name, { optional = false } = {}) => {
  if (!present(v)) { if (optional) return null; throw bad(`${L(name)} заавал шаардлагатай.`); }
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) throw bad(`${L(name)} 2026-09-30 хэлбэрийн огноо байх ёстой.`);
  return v;
};
const bool = (v, name, { optional = false } = {}) => {
  if (!present(v)) { if (optional) return null; throw bad(`${L(name)} заавал шаардлагатай.`); }
  if (typeof v !== 'boolean') throw bad(`${L(name)} тийм/үгүй утга байх ёстой.`);
  return v;
};
module.exports = { str, int, num, oneOf, uuid, date, bool, present };
