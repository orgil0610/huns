// Checks an image sent as a base64 data URL ("data:image/jpeg;base64,...") and stores it as <folder>/<random>.<ext>.
// Where it is stored depends on the platform: back/uploads/ on a laptop, R2 on Cloudflare.
// No extra npm package is needed. The file type is checked from the file's own bytes, not only from the label.
const crypto = require('crypto');
const { platform } = require('../platform');
const { bad } = require('./httpError');

const PREFIX = '/uploads/';
const MAX_BYTES = 6 * 1024 * 1024; // 6 MB after decoding

// First bytes of each allowed image format.
const SIGNATURES = [
  { ext: 'jpg', type: 'image/jpeg', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: 'png', type: 'image/png', test: (b) => b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { ext: 'webp', type: 'image/webp', test: (b) => b.slice(0, 4).toString('ascii') === 'RIFF' && b.slice(8, 12).toString('ascii') === 'WEBP' },
];

async function saveImage(dataUrl, folder) {
  if (typeof dataUrl !== 'string') throw bad('Оруулах зургаа сонгоно уу.');
  const m = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\s]+)$/.exec(dataUrl);
  if (!m) throw bad('Зураг JPG, PNG эсвэл WEBP байх ёстой.');
  return saveBuffer(Buffer.from(m[2], 'base64'), folder);
}

// Same checks for raw file bytes (used by the seed script).
async function saveBuffer(buf, folder) {
  if (buf.length < 100) throw bad('Зургийн файл хоосон эсвэл гэмтэлтэй байна.');
  if (buf.length > MAX_BYTES) throw bad('Зураг 6 MB-аас том байна.');
  const kind = SIGNATURES.find((s) => s.test(buf));
  if (!kind) throw bad('Зураг JPG, PNG эсвэл WEBP байх ёстой.');
  const key = `${folder}/${crypto.randomUUID()}.${kind.ext}`;
  await platform().storage.put(key, buf, kind.type);
  return PREFIX + key;
}

// Removes a photo this API saved earlier. Links to other websites are left alone.
// A failure only leaves an unused file behind, so it is logged and does not fail the request.
async function removeImage(url) {
  if (typeof url !== 'string' || !url.startsWith(PREFIX)) return;
  try { await platform().storage.remove(url.slice(PREFIX.length)); } catch (err) { console.error('Photo not removed', url, err.message); }
}
const removeImages = (urls) => Promise.all(urls.map(removeImage));

const isImage = (buf) => buf.length >= 100 && SIGNATURES.some((s) => s.test(buf));

module.exports = { saveImage, saveBuffer, removeImage, removeImages, isImage };
