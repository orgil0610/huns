# Онлайн болгох (Cloudflare)

Сайт: https://malkhuu.tanks4.fun

Нэг Worker бүгдийг ажиллуулна. Ижил хаяг дээр байгаа тул CORS хэрэггүй.

| хаяг | юу ажиллах | код |
|---|---|---|
| `/api/...` | Express API | `back/src/app.js` |
| `/uploads/...` | зураг, R2 `malkhuu-photos` | `cloudflare/src/worker.mjs` |
| бусад | бэлэн файл болгосон сайт | `front/` → `front/out` |

Өгөгдлийн сан: PostgreSQL (Neon, Сингапур), Hyperdrive `malkhuu-db`-ээр холбогдоно.
Зөөврийн компьютер ба Cloudflare хоёрын ялгаа зөвхөн `back/src/platform/` болон `cloudflare/src/platform.mjs`-д байна.

## Шинэ хувилбар гаргах
```bash
cd back && npm ci && cd ../front && npm ci && cd ../cloudflare && npm ci
npm run deploy
```
Шинэ migration байвал эхлээд: `cd back && DATABASE_URL='<Neon хаяг>' DB_SSL=true npm run migrate`.
Migration-аа хуучин код эвдэхгүйгээр бич: эхлээд багана нэм, дараа нь кодоо гарга.

## Автоматаар гаргах (GitHub Actions)
`main` руу push хиймэгц `.github/workflows/release.yml` бүх шалгалтыг ажиллуулж, давсан бол шууд онлайн гаргана.
- Нэг удаа: repo-ийн Settings → Secrets and variables → Actions → `CLOUDFLARE_API_TOKEN` нэмнэ. Түлхүүргүй бол зөвхөн шалгана, гаргахгүй.
- Шинэ migration орсон push өөрөө гарахгүй. Migration-аа гараар ажиллуулаад Actions → Test and release → Run workflow → `migrated` гэж сонгоно.
- Push хийхээс өмнө өөрөө шалгах: `createdb malchin_ci`, дараа нь
  `DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/malchin_ci npm run test:all` (тэр сангийн өгөгдлийг устгана).

## Өөрийн компьютер дээр Worker-ийг турших
```bash
echo "JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(48).toString('hex'))")" > .dev.vars
CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE=postgresql://USER:PASSWORD@localhost:5432/malchin_market npm run dev
```

## Хаяг солих
`wrangler.jsonc` доторх `routes` мөрийг сольж дахин `npm run deploy`. Өөр газар засах зүйлгүй.

## Анхаарах
- Онлайн өгөгдлийн сан дээр `npm run seed` бүү ажиллуул: бүх өгөгдлийг устгана.
- Нууц үг, түлхүүр GitHub дээр орохгүй. `JWT_SECRET`: `npx wrangler secret put JWT_SECRET`.
- Hyperdrive-ийн кэш унтраалттай. Асаавал хадгалсан өөрчлөлт нэг минут хүртэл хуучнаараа харагдана.
