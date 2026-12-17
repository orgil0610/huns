const router = require('express').Router();
const ah = require('../utils/asyncHandler');
const { auth, requireRole } = require('../middleware/auth');
const { limitLogin, limitRegister, limitWrites } = require('../middleware/rateLimit');
const A = require('../controllers/authController');
const P = require('../controllers/publicController');
const H = require('../controllers/herderController');
const C = require('../controllers/customerController');

// Auth
router.post('/auth/register', limitRegister, ah(A.register));
router.post('/auth/login', limitLogin, ah(A.login));
router.get('/auth/me', auth, ah(A.me));
router.put('/auth/me/avatar', auth, ah(A.setAvatar));     // profile picture, herder or customer
router.delete('/auth/me/avatar', auth, ah(A.removeAvatar));

// Public (no sign-in): browsing herders, public animals and products
router.get('/species', ah(P.species));
router.get('/herders', ah(P.herders));
router.get('/herders/:slug', ah(P.herder));
router.get('/animals', ah(P.animals));
router.get('/animals/:id', ah(P.animal));
router.get('/products', ah(P.products));
router.get('/products/:id', ah(P.product));

// Herder area
const h = requireRole('herder');
router.get('/herder/dashboard', h, ah(H.dashboard));
router.get('/herder/insights', h, ah(H.insights));
router.get('/herder/animals', h, ah(H.listAnimals));
router.post('/herder/animals', h, ah(H.createAnimal));
router.get('/herder/animals/:id', h, ah(H.getAnimal));
router.patch('/herder/animals/:id', h, ah(H.updateAnimal));
router.post('/herder/animals/:id/weights', h, ah(H.addWeight));
router.post('/herder/animals/:id/photos', h, ah(H.addPhoto));
router.delete('/herder/animals/:id/photos/:photoId', h, ah(H.deletePhoto));
router.post('/herder/animals/:id/vaccinations', h, ah(H.addVaccination));
router.get('/herder/vaccinations', h, ah(H.listVaccinations));
router.post('/herder/vaccinations/bulk', h, ah(H.bulkVaccinate));
router.patch('/herder/vaccinations/:id/complete', h, ah(H.completeVaccination));
router.get('/herder/products', h, ah(H.listProducts));
router.post('/herder/products', h, ah(H.createProduct));
router.patch('/herder/products/:id', h, ah(H.updateProduct));
router.delete('/herder/products/:id', h, ah(H.deleteProduct));
router.post('/herder/products/:id/images', h, ah(H.addProductImages));
router.delete('/herder/products/:id/images/:imageId', h, ah(H.deleteProductImage));
router.put('/herder/products/:id/images/:imageId/cover', h, ah(H.setProductCover));
router.get('/herder/orders', h, ah(H.listOrders));
router.post('/herder/orders/:id/advance', h, ah(H.advanceOrder));
router.get('/herder/profile', h, ah(H.getProfile));
router.patch('/herder/profile', h, ah(H.updateProfile));
router.put('/herder/herd-counts/:species', h, ah(H.setHerdCount));
router.put('/herder/herd-yearly', h, ah(H.setYearly));

// Customer area
const c = [...requireRole('customer'), limitWrites];
router.post('/orders', c, ah(C.checkout));
router.get('/orders', c, ah(C.listOrders));
router.get('/favorites', c, ah(C.listFavorites));
router.get('/favorites/products', c, ah(C.listFavoriteProducts));
router.put('/favorites/products/:productId', c, ah(C.addFavoriteProduct));
router.delete('/favorites/products/:productId', c, ah(C.removeFavoriteProduct));
router.put('/favorites/:herderId', c, ah(C.addFavorite));
router.delete('/favorites/:herderId', c, ah(C.removeFavorite));
router.put('/herders/:herderId/review', c, ah(C.review));

module.exports = router;
