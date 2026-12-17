const { HttpError } = require('../utils/httpError');

const notFound = (_req, _res, next) => next(new HttpError(404, 'Хаяг олдсонгүй.'));

// Turns database errors into clear 4xx answers; hides internals for real server faults.
function errorHandler(err, _req, res, _next) {
  let status = err.status, message = err.message;
  if (err.type === 'entity.too.large') { status = 413; message = 'Файл хэт том байна. 6 MB-аас бага зураг ашиглана уу.'; }
  else if (err.type === 'entity.parse.failed') { status = 400; message = 'Хүсэлтийн өгөгдөл буруу байна.'; }
  else if (status === 404 && err.code === 'ENOENT') { message = 'Файл олдсонгүй.'; }
  else if (!status && (err.code === 'ECONNREFUSED' || err.code === '3D000' || err.code === '28P01')) {
    status = 503; message = 'Өгөгдлийн сантай холбогдож чадсангүй. back/.env дахь DATABASE_URL болон PostgreSQL ажиллаж байгааг шалгана уу.';
    console.error(err.message);
  } else if (!status && (err.code === '42P01' || err.code === '42703')) {
    // A table or column is missing: new migrations were added but not applied yet.
    status = 500; message = 'Өгөгдлийн сан хуучин байна. back хавтсанд "npm run migrate" ажиллуулаад серверээ дахин асаана уу.';
    console.error(err.message);
  }
  if (!status) {
    const map = { 23505: [409, 'Ийм утга аль хэдийн байна.'], 23503: [400, 'Холбогдох бүртгэл олдсонгүй.'],
      23514: [400, 'Утга зөвшөөрөгдөх хязгаараас гадуур байна.'], 23502: [400, 'Шаардлагатай утга дутуу байна.'],
      '22P02': [400, 'Утгын формат буруу байна.'], '22007': [400, 'Огнооны формат буруу байна.'],
      '22008': [400, 'Ийм огноо байхгүй.'], '22003': [400, 'Тоо хэт том байна.'], '22021': [400, 'Текстэд зөвшөөрөгдөхгүй тэмдэгт байна.'] };
    if (err.code === 'P0001') { status = 400; }
    else if (map[err.code]) { [status, message] = map[err.code]; }
    else { status = 500; message = 'Сервер дээр алдаа гарлаа.'; console.error(err); }
  }
  res.status(status).json({ error: message });
}
module.exports = { notFound, errorHandler };
