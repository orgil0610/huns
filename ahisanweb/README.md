# Malchin Market: PostgreSQL database and API

Add-on for `ahisanweb/back` (Express + `pg`, JavaScript) and `ahisanweb/front` (Next.js). Everything here is **new files**; nothing existing was edited or removed. If `back/package.json` or `back/src/` already exist in your project, merge instead of overwriting (see "Merging").

## 1. Set up
```bash
# 1. Create the database (PostgreSQL 13 or newer)
createuser --pwprompt malchin
createdb --owner malchin malchin_market

# 2. Configure the backend
cd ahisanweb/back
cp .env.example .env        # set DATABASE_URL and JWT_SECRET (generator command is in the file)
npm install

# 3. Create the tables, add demo data, start the API
npm run migrate             # npm run migrate:status shows applied/pending
npm run seed                # optional demo data from the prototype
npm run dev                 # http://localhost:4000/api/health

# 4. Frontend
cd ../front
cp .env.example .env.local  # NEXT_PUBLIC_API_URL=http://localhost:4000/api
```
No migration tool? `psql "$DATABASE_URL" -f back/schema.sql` applies the same schema (it is the four migrations joined; use one method, not both).
Demo logins after seeding: `batbayar@example.mn` (herder), `customer@example.mn` (customer), password = `SEED_PASSWORD`.
Smoke test (API running, freshly seeded): `bash back/scripts/smoke.sh`.

## 1b. Шинэ: бүтээгдэхүүний зураг, устгах, профайл зураг (migration 008)
```bash
cd back && npm run migrate   # 008_product_images_avatars.sql
npm run seed                 # АНХААР: бүх датаг (бүртгэл, мал, бүтээгдэхүүн, захиалга, upload хийсэн зураг) устгаад зурагтай demo дата оруулна
```
- **Бүтээгдэхүүн нэмэхэд зураг**: 1-8 зураг зэрэг сонгоно. Эхэлж нэмсэн зураг нь нүүр зураг (карт дээр гарна); "Нүүр болгох"-оор сольж болно. Дэлгэрэнгүй хуудсанд бүх зураг сумтай + жижиг зургуудтай харагдана. Дараа нь нэмэх / устгах боломжтой.
- **Бүтээгдэхүүн устгах**: "Миний бүтээгдэхүүн" → "Устгах". Зураг, хадгалсан (♥) нь хамт устна; өмнөх захиалгын түүх (нэр, үнэ) хадгалагдана. Зөвхөн өөрийн бүтээгдэхүүнийг устгана.
- **Профайл зураг**: малчин "Профайл" хуудаснаас, хэн ч дээд мөрөн дэх дугуй зураг дээр дарж солино. Малчны нийтийн хуудас, картан дээр харагдана.
- **Seed зураг**: интернэттэй үед Wikimedia Commons-оос жинхэнэ зураг татаж `images/cache/`-д хадгална (`images/CREDITS.md`). Интернетгүй бол `images/fallback/` дахь зурсан зургийг хэрэглэнэ. `npm run seed -- --offline` нь шууд зурсан зургийг ашиглана.
- API: `POST herder/products` (`images: [dataUrl...]`), `DELETE herder/products/:id`, `POST herder/products/:id/images`, `DELETE herder/products/:id/images/:imageId`, `PUT herder/products/:id/images/:imageId/cover`, `PUT|DELETE auth/me/avatar` (`{ dataUrl }`).

## 2. Tables (derived from the prototype)
| Table | Purpose | Prototype feature |
|---|---|---|
| `users` | Sign-in accounts with role `herder` or `customer`; unique email (case-insensitive) | Role selection |
| `herder_profiles` | Public herder page: slug, name, province/soum/bag, story | Herder profile, "Explore herders" |
| `species` | Reference data for the five animals: Mongolian/English name, young name, allowed sexes and purposes | Five livestock cards, category pages |
| `herd_counts` | Herd total per herder per species (can exceed individually registered animals) | Dashboard card totals |
| `herd_yearly` | Herd size, births, purchases, sales, losses per year | Insights charts |
| `animals` | One row per registered animal: tag, species, breed, sex, purpose, birth date, status, public flag, care notes | Add livestock, category pages, profiles |
| `animal_weights` | Weight history (one per animal per day) | Growth chart, weight records |
| `animal_photos` | Timeline photos (URLs; upload storage is a placeholder) | Growth timeline |
| `vaccinations` | Vaccine, due date, date given, vet-verified flag and name | Health page, reminders |
| `products` | Herder listings: category, species, price (MNT), unit, stock, pickup/delivery | My products, marketplace |
| `orders` / `order_items` | One order per herder per checkout, four stages; items keep name and price at purchase | Cart, order tracking |
| `favorites` | Customer-saved herders | Favorites |
| `reviews` | 1 to 5 rating and comment, one per customer per herder | Herder reviews |
| `schema_migrations` | Created by the migration runner | n/a |
View `animal_overview` adds age in months, young/adult, latest weight and vaccination status (`up_to_date`, `upcoming`, `overdue`, `no_record`) so the app and API compute them in one place.

## 3. Integrity rules in the database
- Unique: email, herder slug, order number, `(herder, tag)`, `(animal, date)` weight, one review per customer per herder.
- Checks: positive prices and weights, stock never below 0, rating 1 to 5, tag format, a product must allow pickup or delivery.
- Triggers: a ram cannot be a "Mare" (sex and purpose are validated per species); only herder accounts get profiles; only customer accounts order, favorite or review; orders can only move forward; `updated_at` is maintained automatically.
- Vet verification (`verified_by_vet`) needs a done date and a verifier name, and the API never lets a herder set it, so herder entries are never shown as certified.
- Transactions: registering an animal with its first weight, checkout (locks products, checks stock, splits per herder, decrements stock), and advancing an order. Any failure rolls back.
- Every query uses `$1, $2...` placeholders. Passwords use scrypt. The database URL exists only in `back/.env`.

## 4. API (all under `/api`; herder and customer routes need `Authorization: Bearer <token>`)
Public: `GET species, herders, herders/:slug, animals?species&forSale&herder, animals/:id, products?category&species&herder&province&maxPrice&inStock&sort&q, products/:id`
Auth: `POST auth/register, auth/login`, `GET auth/me`
Herder: `GET herder/dashboard, herder/insights, herder/animals?species&stage&sex&breed&vaccination&forSale&breeding&recent, herder/animals/:id, herder/vaccinations, herder/products, herder/orders, herder/profile` · `POST herder/animals, herder/animals/:id/{weights|photos|vaccinations}, herder/products, herder/orders/:id/advance` · `PATCH herder/animals/:id, herder/products/:id, herder/vaccinations/:id/complete, herder/profile` · `PUT herder/herd-counts/:species, herder/herd-yearly`
Customer: `POST orders` (`{items:[{productId,quantity}], fulfilment}`), `GET orders, favorites`, `PUT/DELETE favorites/:herderId`, `PUT herders/:herderId/review`
Frontend client: `front/lib/api.js` (one function per endpoint).

## 5. Not stored on purpose
The prototype's "Message herder", "Ask the herder", payment and photo-upload buttons are placeholders, so there are no tables for them. The cart stays in the browser until checkout. Add them when those features are built.

## 6. Verification status
Checked: all backend JavaScript passes `node --check`; the ER diagram renders; the SQL was reviewed by hand. **Not run:** this environment has no PostgreSQL or network, so the migrations, seed and endpoints have not been executed against a real database. Run `npm run migrate && npm run seed`, then `scripts/smoke.sh`, and send me any error text to fix.

## 7. Merging into an existing project
Copy `back/src/*` folders you don't already have; if your backend already has `src/config`, `routes` etc., keep your files and register `routes/index.js` under `/api`. Merge the `dependencies` from `back/package.json` into yours. `front/lib/api.js` and the two `.env.example` files are new names.

## 8. Frontend (Next.js App Router, JavaScript) matching the Figma design
Run: `cd front && cp .env.example .env.local && npm install && npm run dev` (API must be running on port 4000).
| Route | Screen |
|---|---|
| `/` | Role selection (herder or customer) |
| `/login` | Sign in and register |
| `/herder` | Dashboard with the five livestock cards |
| `/herder/livestock`, `/herder/livestock/[species]`, `/herder/livestock/[species]/new` | Livestock overview, category page with filters, add-animal form |
| `/herder/animals/[id]` | Animal detail: weight chart, vaccinations, growth timeline |
| `/herder/insights`, `/herder/health`, `/herder/products`, `/herder/orders`, `/herder/profile` | Herder tools |
| `/shop`, `/shop/livestock`, `/shop/livestock/[species]` | Customer home, five livestock, species page (herders, live animals, products) |
| `/shop/herders/[slug]`, `/shop/animals/[id]` | Public herder profile, public animal records |
| `/shop/market`, `/shop/products/[id]`, `/shop/cart`, `/shop/orders`, `/shop/favorites` | Marketplace, product, cart and checkout, orders and reviews, favorites |
Herder routes are guarded (`useRequireRole`); browsing the shop is open, while checkout, orders and favorites ask for a customer sign-in. The cart is kept in the browser (localStorage) until checkout.
Folders: `app/` routes, `components/` shared UI (Shell, SpeciesCard, cards, ui), `lib/` (api client, auth, cart, formatting, species meta, useApi hook).

## 9. Update: shop-first entry, lighter colors, hearts on cards
- `/` now opens the customer shop (`/shop`). There is no role question. Herders use **I am a herder** in the top bar (sign in at `/login?role=herder`).
- Dark mode was removed so the site is always light.
- Heart on product and herder cards (`components/FavoriteButton.js`, uses `public/icons/heart.png` and a red filled heart when saved). Guests who tap it are sent to the customer sign-in. Saved items appear on `/shop/favorites`.
- New migration `005_favorite_products.sql` (table `favorite_products`) and endpoints `GET /favorites/products`, `PUT|DELETE /favorites/products/:productId`. Run `npm run migrate` after copying.

## 10. Шинэчлэл (2026-12): зураг, дизайн, монгол хэл, fetch алдаа
**Ажиллуулах:** `cd back && npm run migrate` (шинэ `007_photo_uploads.sql`), дараа нь API-г дахин асаа. Монгол туршилтын өгөгдөл хэрэгтэй бол хоосон DB дээр `npm run seed`.

- **Малын зураг:** малчин малын хуудсанд "Зургийн бүртгэл" хэсгээс жин бүртгэдэг шиг огноотой зураг нэмнэ (утсан дээр камер шууд нээгдэнэ). Картан дээрх камер товчоор ч шууд нэмж болно. Хамгийн сүүлийн зураг карт дээр гарна. Зураг `back/uploads/`-д хадгалагдаж `/uploads/...`-аар үйлчлэгдэнэ (JPG/PNG/WEBP, 6 MB хүртэл; хөтөч илгээхээсээ өмнө 1600px болгож багасгана).
- **Картууд:** зураг картын ирмэг хүртэл томорсон, хоосон зай багассан.
- **Шүүлтүүр:** зүүн талд, гүйлгэхэд наалттай (sticky); Зах хуудас ч мөн адил.
- **Хэрэглэгч тал:** дулаан өнгө, захиалахыг уриалсан дизайн, "Махны хөтөч" — 5 малын махны хэсгийн зураг, hover хийхэд тайлбар гарна (`components/CutsDiagram.js`, `lib/cuts.js`).
- **Малчин тал:** энгийн ногоон, том товч. Зөвхөн үхэртэй малчинд зөвхөн үхэр харагдана; "Өөр мал нэмэх"-ээр шинэ төрөл нэмнэ.
- **Бүх бичвэр монгол** (API-ийн алдааны мессеж ч мөн).
- **Fetch алдааны засвар:** CORS (127.0.0.1 / өөр порт), сервер унтарсан үеийн ойлгомжтой мессеж, migrate ажиллуулаагүй DB-ийн мессеж, Зах хуудасны үнэ "0" → 400 алдаа, хуучин хариу шинийг дарж бичих, нэвтрээгүй үеийн 401, мөн огноо UTC+8 бүсэд 1 өдрөөр хойш харагддаг байсныг (`config/db.js`) засав.

## 11. Шинэчлэл (2026-12-17): онлайн болсон
Сайт: https://malkhuu.tanks4.fun. Яаж ажилладаг, яаж гаргах: `cloudflare/README.md`.

**Энэ хувилбарыг татсаны дараа:** `cd back && npm install && npm run migrate` (шинэ `009_checkout_key.sql`), `cd ../front && npm install`. Ажиллуулах арга хэвээрээ.

- Өөрийн компьютер ба Cloudflare хоёрын ялгаа зөвхөн `back/src/platform/`-д байна: өгөгдлийн сангийн холболт, зураг хадгалах, оролдлогын хязгаар.
- Зураг хадгалдаг функцүүд (`saveImage`, `removeImage`) одоо `await`-тай.
- Хаягтаа id-тай хуудас `useParams()`-ын оронд `lib/useRouteParams.js`-ийг ашиглана.
- Зассан: малчны хувийн тэмдэглэл худалдан авагчид харагддаг байсан, Хадгалсан хуудаснаас сагсанд нэмсэн бүтээгдэхүүнийг захиалах боломжгүй байсан, хоёр дарахад хоёр захиалга үүсдэг байсан.
- Хязгаар: хүлээгдэж буй захиалга 10, малчинд бүтээгдэхүүн 200, мал 2000, нэг малд зураг 40. Үнэлгээг захиалга дууссаны дараа өгнө.
