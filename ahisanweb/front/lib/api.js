// Small API client for the Next.js frontend.
// The token is kept in memory plus sessionStorage. For stricter security, move it to an httpOnly cookie set by the API.
const BASE = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api').replace(/\/+$/, '');
// Origin of the API without "/api", used to show uploaded photos ("/uploads/...").
export const API_ORIGIN = BASE.replace(/\/api$/, '');

let token = null;
export const setToken = (t) => {
  token = t;
  if (typeof window === 'undefined') return;
  try { t ? sessionStorage.setItem('mm_token', t) : sessionStorage.removeItem('mm_token'); } catch { /* storage blocked */ }
};
export const getToken = () => {
  if (token) return token;
  if (typeof window === 'undefined') return null;
  try { return sessionStorage.getItem('mm_token'); } catch { return null; }
};

// Turns a stored photo URL into one the browser can load. Uploaded photos are saved as "/uploads/..." on the API.
export const assetUrl = (u) => (!u ? '' : u.startsWith('/uploads/') ? `${API_ORIGIN}${u}` : u);

// Clear error text instead of the browser's bare "Failed to fetch".
const NETWORK_MSG = process.env.NODE_ENV === 'production' ? 'Сервертэй холбогдож чадсангүй. Интернэтээ шалгаад дахин оролдоно уу.'
  : `Сервертэй холбогдож чадсангүй (${API_ORIGIN}). Back сервер ажиллаж байгаа эсэх (cd back && npm run dev), front/.env.local дахь NEXT_PUBLIC_API_URL зөв эсэхийг шалгана уу.`;

async function request(method, path, { body, query, timeout = 20000 } = {}) {
  const qs = query ? new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString() : '';
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeout) : null;
  const t = getToken();
  let res;
  try {
    res = await fetch(`${BASE}${path}${qs ? `?${qs}` : ''}`, {
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(t ? { Authorization: `Bearer ${t}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: ctrl?.signal,
      cache: 'no-store',
    });
  } catch (e) {
    const timedOut = e?.name === 'AbortError';
    throw Object.assign(new Error(timedOut ? 'Сервер хэт удаан хариулж байна. Дахин оролдоно уу.' : NETWORK_MSG), { status: 0, network: true });
  } finally {
    if (timer) clearTimeout(timer);
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && t) setToken(null); // expired session: forget the token so pages stop failing
    throw Object.assign(new Error(data.error || `Хүсэлт амжилтгүй (${res.status}).`), { status: res.status });
  }
  return data;
}
const get = (p, query) => request('GET', p, { query });

export const api = {
  // auth
  register: (b) => request('POST', '/auth/register', { body: b }).then((d) => (setToken(d.token), d)),
  login: (b) => request('POST', '/auth/login', { body: b }).then((d) => (setToken(d.token), d)),
  me: () => get('/auth/me'),
  setAvatar: (dataUrl) => request('PUT', '/auth/me/avatar', { body: { dataUrl }, timeout: 60000 }), // returns { user }
  removeAvatar: () => request('DELETE', '/auth/me/avatar'),
  logout: () => setToken(null),
  // public / customer browsing
  species: () => get('/species'),
  herders: (q) => get('/herders', q),
  herder: (slug) => get(`/herders/${encodeURIComponent(slug)}`),
  animals: (q) => get('/animals', q),          // { species, forSale, herder }
  animal: (id) => get(`/animals/${id}`),
  products: (q) => get('/products', q),        // { category, species, herder, province, maxPrice, inStock, sort, q }
  product: (id) => get(`/products/${id}`),
  // customer
  checkout: (items, fulfilment, checkoutKey) => request('POST', '/orders', { body: { items, fulfilment, checkoutKey } }),
  myOrders: () => get('/orders'),
  favorites: () => get('/favorites'),
  addFavorite: (herderId) => request('PUT', `/favorites/${herderId}`),
  removeFavorite: (herderId) => request('DELETE', `/favorites/${herderId}`),
  favoriteProducts: () => get('/favorites/products'),
  addFavoriteProduct: (id) => request('PUT', `/favorites/products/${id}`),
  removeFavoriteProduct: (id) => request('DELETE', `/favorites/products/${id}`),
  review: (herderId, body) => request('PUT', `/herders/${herderId}/review`, { body }),
  // herder
  dashboard: () => get('/herder/dashboard'),
  insights: () => get('/herder/insights'),
  herderAnimals: (q) => get('/herder/animals', q),
  herderAnimal: (id) => get(`/herder/animals/${id}`),
  addAnimal: (b) => request('POST', '/herder/animals', { body: b }),
  updateAnimal: (id, b) => request('PATCH', `/herder/animals/${id}`, { body: b }),
  addWeight: (id, b) => request('POST', `/herder/animals/${id}/weights`, { body: b }),
  // { dataUrl } for an uploaded image or { url } for a web link, plus takenOn and caption
  addPhoto: (id, b) => request('POST', `/herder/animals/${id}/photos`, { body: b, timeout: 60000 }),
  deletePhoto: (id, photoId) => request('DELETE', `/herder/animals/${id}/photos/${photoId}`),
  addVaccination: (id, b) => request('POST', `/herder/animals/${id}/vaccinations`, { body: b }),
  vaccinations: () => get('/herder/vaccinations'),
  bulkVaccinate: (b) => request('POST', '/herder/vaccinations/bulk', { body: b }), // { animalIds, vaccine, administeredOn | dueOn }
  completeVaccination: (id, b) => request('PATCH', `/herder/vaccinations/${id}/complete`, { body: b }),
  herderProducts: () => get('/herder/products'),
  // b.images: list of photo data URLs (or https links); the first one is the cover
  addProduct: (b) => request('POST', '/herder/products', { body: b, timeout: 120000 }),
  updateProduct: (id, b) => request('PATCH', `/herder/products/${id}`, { body: b }),
  deleteProduct: (id) => request('DELETE', `/herder/products/${id}`),
  addProductImages: (id, images) => request('POST', `/herder/products/${id}/images`, { body: { images }, timeout: 120000 }),
  deleteProductImage: (id, imageId) => request('DELETE', `/herder/products/${id}/images/${imageId}`),
  setProductCover: (id, imageId) => request('PUT', `/herder/products/${id}/images/${imageId}/cover`),
  herderOrders: () => get('/herder/orders'),
  advanceOrder: (id) => request('POST', `/herder/orders/${id}/advance`),
  profile: () => get('/herder/profile'),
  updateProfile: (b) => request('PATCH', '/herder/profile', { body: b }),
  setHerdCount: (species, headCount) => request('PUT', `/herder/herd-counts/${species}`, { body: { headCount } }),
};
