// Saves an image sent as a base64 data URL ("data:image/jpeg;base64,...") to back/uploads/<folder>/.
// No extra npm package is needed. The file type is checked from the file's own bytes, not only from the label.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { bad } = require('./httpError');

const ROOT = path.join(__dirname, '..', '..', 'uploads');
const MAX_BYTES = 6 * 1024 * 1024; // 6 MB after decoding

// First bytes of each allowed image format.
const SIGNATURES = [
  { ext: 'jpg', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: 'png', test: (b) => b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { ext: 'webp', test: (b) => b.slice(0, 4).toString('ascii') === 'RIFF' && b.slice(8, 12).toString('ascii') === 'WEBP' },
];

function saveImage(dataUrl, folder) {
  if (typeof dataUrl !== 'string') throw bad('Оруулах зургаа сонгоно уу.');
  const m = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\s]+)$/.exec(dataUrl);
  if (!m) throw bad('Зураг JPG, PNG эсвэл WEBP байх ёстой.');
  return saveBuffer(Buffer.from(m[2], 'base64'), folder);
}

// Same checks for raw file bytes (used by the seed script).
function saveBuffer(buf, folder) {
  if (buf.length < 100) throw bad('Зургийн файл хоосон эсвэл гэмтэлтэй байна.');
  if (buf.length > MAX_BYTES) throw bad('Зураг 6 MB-аас том байна.');
  const kind = SIGNATURES.find((s) => s.test(buf));
  if (!kind) throw bad('Зураг JPG, PNG эсвэл WEBP байх ёстой.');
  const dir = path.join(ROOT, folder);
  fs.mkdirSync(dir, { recursive: true });
  const name = `${crypto.randomUUID()}.${kind.ext}`;
  fs.writeFileSync(path.join(dir, name), buf);
  return `/uploads/${folder}/${name}`;
}

// Removes a file this API saved earlier. Links to other websites are left alone.
function removeImage(url) {
  if (typeof url !== 'string' || !url.startsWith('/uploads/')) return;
  const file = path.normalize(path.join(ROOT, url.slice('/uploads/'.length)));
  if (!file.startsWith(ROOT + path.sep)) return; // never leave the uploads folder
  fs.promises.unlink(file).catch(() => {});
}

const isImage = (buf) => buf.length >= 100 && SIGNATURES.some((s) => s.test(buf));

module.exports = { saveImage, saveBuffer, removeImage, isImage, UPLOAD_ROOT: ROOT };
