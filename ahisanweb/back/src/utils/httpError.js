class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
module.exports = { HttpError, bad: (m) => new HttpError(400, m), notFound: (m = 'Not found') => new HttpError(404, m) };
