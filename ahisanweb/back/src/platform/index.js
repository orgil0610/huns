// The few things that differ between a laptop and Cloudflare: database connection, photo storage, rate limit.
// The rest of the API only talks to platform(), so the same code runs in both places.
//
// A platform has:
//   pool()                              a pg Pool for the current request
//   storage.put(key, bytes, type)       saves a photo; storage.remove(key) deletes it
//   visitor(req)                        who is asking, when nobody is signed in
//   rateLimit({ name, key, windowMs, max })   true while this key may go on
//   servesUploads                       true when the API itself serves /uploads/... (laptop only)
let current = null;

exports.platform = () => {
  current ??= require('./node');
  return current;
};
exports.usePlatform = (platform) => { current = platform; };
