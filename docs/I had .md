# Build prompt: Sanad — ko'p sotuvchili marketplace

> Bu prompt loyihani **nima qilishi** va **qanday ishlashi** haqida. Unda papka va fayl nomlari ataylab yo'q.
> Papkalar tuzilishini loyiha egasi o'zi yaratib beradi. Sen har bir kodni, sozlamani va hujjatni
> **papka nomiga qarab** joylashtirasan.

---

## 0. Ish qoidalari (eng muhim)

1. **Joyni papka nomidan aniqla.** Ishni boshlashdan oldin mavjud papkalar daraxtini o'qi. Har bir yangi narsa uchun
   eng mos papkani nomiga qarab tanla (masalan, nomida "seller" bo'lsa — sotuvchiga oid narsa, "bot" — Telegram bot,
   "docker"/"infra"/"deploy" — ishga tushirish sozlamalari va hokazo).
2. **Mos papka yo'q bo'lsa — so'ra.** O'zingcha yangi yuqori darajadagi papka ochma. Qisqa savol ber:
   "X uchun joy topmadim, A papkasiga qo'yaymi yoki yangi papka ochaymi?"
3. **Har bir papkaga qisqa izoh** (o'zbek tilida, 5–15 qator): bu papka nima qiladi, unga nima qo'shiladi,
   nimaga bog'liq. Uzun hujjat yozma.
4. **Tushunarli kod.** Loyiha egasi kodni o'zi o'zgartira olishi kerak: oddiy nomlar, bitta joyda bitta vazifa,
   murakkab "sehr"siz. Izohlar faqat "nima uchun" degan savolga javob bersin.
5. **Bosqichma-bosqich ishla** (7-bo'lim). Har bosqich oxirida: testlar o'tadi, ishga tushirib tekshiriladi,
   alohida commit qilinadi. Git tarixidan commit o'chirma.
6. **Sirlarni kodga yozma.** Tokenlar, parollar, kalitlar faqat muhit o'zgaruvchilarida (environment variables);
   ularning namunasi bo'sh qiymatlar bilan alohida saqlanadi va repozitoriyga sirlarning o'zi tushmaydi.
7. **Tushuntirishlar o'zbek tilida**, oddiy so'zlar bilan.

---

## 1. Loyiha nima

**Sanad** — O'zbekiston uchun ko'p sotuvchili (multi-vendor) internet-do'kon. Tillar: **o'zbek, rus, ingliz**.

Asosiy oqim:
**sotuvchi ariza beradi → menejer tasdiqlaydi → do'kon ochiladi → tovar qo'shiladi → xaridor topadi →
savat → buyurtma → sotuvchi yuboradi → xaridor oladi → sharh qoldiradi.**

Kim nimadan foydalanadi:

| Foydalanuvchi | Qayerda ishlaydi | Domen |
|---|---|---|
| Xaridor (mijoz) | Telegram Mini App (asosiy) | `e-com.continium.uz` |
| Sotuvchi | Sotuvchi paneli (Telegram ichida ham, brauzerda ham) | `seller.continium.uz` |
| Menejer / admin / support / moliya | Menejer paneli (Telegram ichida ham, brauzerda ham) | `manager.continium.uz` |
| Dasturchi | API hujjatlari (Swagger) | `docs.continium.uz` |
| Hamma | Oddiy veb-sayt | `panel.continium.uz` |

Har bir yuza (surface) uchun alohida Telegram bot bo'ladi: mijoz boti, sotuvchi boti, menejer boti, docs boti.
Bot Mini App sifatida tegishli domenni ochadi.

---

## 2. Texnologiyalar

| Qism | Tanlov |
|---|---|
| Backend | Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2 (async) + asyncpg, Alembic (migratsiyalar) |
| Baza | PostgreSQL 16 (kengaytmalar: `pg_trgm`, `citext`) |
| Navbat / kesh | Redis 7; fon vazifalari: Celery (worker + beat) |
| Rasmlar | S3-mos xotira: MinIO (o'zimizda) yoki Cloudflare R2 — faqat sozlama bilan almashadi |
| Frontend | Next.js 15 + TypeScript + Tailwind; umumiy UI to'plami, umumiy tarjima lug'atlari, umumiy API-klient |
| Telegram bot | Python, aiogram 3 |
| Ishga tushirish | Docker Compose, nginx (reverse proxy), Cloudflare Tunnel (HTTPS, port ochmasdan) |
| Sifat | Backend: pytest, ruff, mypy, modul chegaralari tekshiruvi; frontend: ESLint, tsc, Vitest; CI: GitHub Actions |

---

## 3. Backend: modullar va biznes qoidalari

Backend — **modulli monolit**: bitta dastur, lekin ichi aniq chegaralangan modullarga bo'lingan.
Har bir modulda bir xil qatlamlar bor: API (endpointlar) → servis (biznes qoidalar) → repozitoriy (baza) → modellar,
sxemalar (kirish/chiqish), hodisalar (events), testlar, qisqa izoh. Qoidalar:

- Modul boshqa modulning **ichiga** kirmaydi — faqat uning servis funksiyalarini chaqiradi yoki hodisasini tinglaydi.
- Umumiy yadro (sozlamalar, baza ulanishi, xatolar, auth, middleware) biznes modullarga **bog'liq bo'lmaydi**
  (buni avtomatik tekshiruv bilan qo'riqla).
- Modullar bir-biriga hodisalar orqali xabar beradi; ishonchlilik uchun **outbox** usuli (hodisa baza tranzaksiyasi
  bilan birga yoziladi, keyin fon jarayoni yuboradi).
- Har bir modul o'zini ro'yxatdan o'tkazadi: nomi, qisqacha vazifasi, qaysi modullarga bog'liq, qaysi hodisalarni
  chiqaradi/tinglaydi, qaysi jadvallari bor. Shu ro'yxatdan "tizim xaritasi" endpointi quriladi
  (dev'da ochiq, prod'da faqat `ops.read` ruxsati bilan).

### 3.1 Identity (hisoblar, kirish, rollar)

- **Telefon + bir martalik kod** (asosiy kirish): kod **Telegram Gateway API** orqali foydalanuvchining Telegram'iga
  keladi (bot tokeni emas, alohida Gateway tokeni). Dev'da kod faqat logga yoziladi (`console` rejimi).
  Kod 6 xonali, hash qilib saqlanadi, muddati bor, urinishlar va soatiga yuborishlar soni cheklangan,
  qayta yuborish pauzasi bor. Birinchi marta kirgan raqam — yangi xaridor hisobi.
  Raqamni egasi tasdiqlasa, avval boshqa birov shu raqam bilan ochgan **tasdiqlanmagan** hisobni egallaydi
  (eski parol va sessiyalar bekor bo'ladi).
- **Telegram Mini App orqali kirish:** Mini App `initData` ni yuboradi, backend uni bot tokeni bilan HMAC orqali
  tekshiradi (muddati sozlanadi, standart 24 soat). Birinchi kirishda: bot foydalanuvchidan **kontakt** (o'z raqami)
  so'raydi → backend raqamni Telegram ID ga bog'laydi → Mini App ism, familiya va parol so'raydi → hisob faol.
  Bot → backend so'rovlari bot tokenidan olingan kalit bilan **imzolanadi** (imzo + vaqt, qayta yuborishdan himoya).
  **Bir nechta bot** bo'lgani uchun backend bir nechta bot tokenini qabul qilishi kerak (mijoz, sotuvchi, menejer).
- **Parol bilan kirish** (email yoki telefon), Argon2 hash, ko'p xato urinishda vaqtincha bloklash.
- **Sessiyalar:** qisqa umrli access token (Ed25519 bilan imzolangan JWT, ~15 daqiqa) + refresh token httpOnly
  cookie'da, har ishlatilganda **almashadi** (rotation); qayta ishlatilsa — butun sessiya bekor.
- **Rollar (RBAC):** platforma rollari (customer, super_admin, admin, moderator, support, support_lead, finance,
  developer) va **do'kon ichidagi** rollar (egasi, menejer, omborchi va h.k.). Ruxsatlar kod ichida bitta katalogda
  e'lon qilinadi va ishga tushishda bazaga sinxronlanadi. Endpointlar "kerakli ruxsat" bilan himoyalanadi;
  ob'ekt darajasida ham tekshiriladi (sotuvchi faqat o'z do'konini ko'radi). Xavfli amallar uchun alohida
  "sezgir amal" tekshiruvi (keyinchalik 2FA shu yerga qo'shiladi).
- Birinchi super admin: foydalanuvchi oddiy kiradi, keyin serverdan buyruq bilan rol beriladi.
- Manzillar (ko'pi bilan 20 ta), profil, til tanlash.

### 3.2 Stores (sotuvchilar va do'konlar)

Ariza → menejer tasdiqlaydi yoki rad etadi → tasdiqlansa do'kon yaratiladi va ariza beruvchi **egasi** bo'ladi.
Xodimlar qo'shish/olib tashlash (do'kon rollari bilan). Do'konni to'xtatish (suspend): u ko'rinmaydi va "muzlaydi".
Do'konda komissiya foizi saqlanadi (keyingi to'lovlar uchun).

### 3.3 Catalog (katalog)

Kategoriyalar (daraxt), brendlar, filtrlar. Tovar → variantlar (o'lcham, rang, narx, SKU).
Rasmlar: sotuvchi rasmlari **7 tomondan**, xaridor rasmlari alohida. Holatlar: qoralama → nashr → arxiv; moderatsiya.

### 3.4 Media (rasmlar)

Brauzer rasmni **to'g'ridan-to'g'ri** S3/MinIO'ga yuklaydi: backend imzolangan yuklash siyosatini (POST policy)
beradi (hajm va tur cheklangan). Rasmlar `https://<sayt>/media/...` orqali beriladi; faylni aniq manzili bilan
o'qish mumkin, bucket ro'yxatini ko'rish mumkin emas.

### 3.5 I18n (tarjima)

Tovar bir tilda yaratiladi, qolgan ikki tilga fonda avtomatik tarjima qilinadi (tarjimon interfeys orqali
almashtiriladi: `none` yoki Claude API). Sotuvchi tarjimani qo'lda tuzata oladi va qayta tarjima so'ray oladi.

### 3.6 Search, Recommendations, Engagement (vitrina)

Qidiruv: PostgreSQL to'liq matnli qidiruv + trigram (xato yozilsa ham topadi), uchala tilda; avtomatik to'ldirish,
qidiruv tarixi, mashhur so'rovlar; arxivlangan tovar topilmaydi; indeks hodisalar bo'yicha yangilanadi.
Bosh sahifa bloklari: yangi, chegirmadagi, mashhur, hafta xitlari; o'xshash tovarlar. Sevimlilar, ko'rishlar.

### 3.7 Inventory, Cart, Orders, Payments (sotib olish)

- Ombor: har variant qoldig'i, harakatlar tarixi, "kam qoldi" ogohlantirishi.
- Savat: mehmon savati ham bor, kirgandan keyin birlashadi.
- Checkout: bitta buyurtma **sotuvchilar bo'yicha** bo'linadi (ota buyurtma + har sotuvchiga alohida buyurtma).
  `Idempotency-Key` sarlavhasi majburiy (ikki marta bosish ikki buyurtma bermaydi).
  Qoldiq **band qilinadi** (rezerv), to'lanmasa belgilangan daqiqadan keyin bo'shatiladi.
  Qoldiq yetmasa — hech narsa o'zgarmaydi.
- To'lov: `PaymentProvider` interfeysi. Hozircha: test provayderi (imzolangan webhook, faqat dev) va
  **"to'lovsiz" rejim** (test ishga tushirish: buyurtma darhol to'langan hisoblanadi, sotuvchiga ketadi, qoldiq
  kamayadi). Keyin: Payme, Click, Uzcard, Humo — yangi provayder klasslari sifatida.
- Buyurtma holatlari: to'lanmagan → to'langan → yuborilgan → yetkazilgan; bekor qilish, to'lov muvaffaqiyatsiz.
  Sotuvchi to'lovdan oldin tasdiqlay olmaydi.
- Qaytarish: xaridor so'raydi → sotuvchi ko'rib chiqadi → pul qaytarishni **moliya** tasdiqlaydi,
  va so'ragan odam o'zi tasdiqlay olmaydi (vazifalarni ajratish).
- Hisob-kitob yozuvlari (ledger) — keyinchalik sotuvchilarga to'lov (payout) uchun.

### 3.8 Reviews, Notifications

Sharhni faqat **tovarni olgan** xaridor qoldiradi; do'kon javob beradi; moderatsiya.
Bildirishnomalar: ilova ichida + email (dev'da logga, prod'da SMTP); buyurtma oqimida xaridor ham, sotuvchi ham oladi.

### 3.9 Analytics, Support, Audit, Platform

- Sotuvchi analitikasi: tushum, buyurtmalar, konversiya, tovarlar bo'yicha, "ko'riladi-yu sotilmaydi".
- Support: tiketlar, yozishmalar, tayinlash; xaridor faqat o'z buyurtmasi bo'yicha tiket ochadi.
- Audit jurnali: **faqat qo'shiladi** (o'zgartirish/o'chirish baza darajasida taqiqlangan), yozuvlar **hash zanjiri**
  bilan bog'langan va zanjirni tekshirish endpointi bor.
- Platforma: fon navbatlari holati, vazifani qayta ishga tushirish (`ops.read`, `ops.jobs_retry`).

### 3.10 Umumiy backend talablari

- Barcha xatolar bir xil formatda: `{status, code: "MODUL.KOD", module, detail, request_id}` (RFC 7807 uslubi).
- Har so'rovga `X-Request-Id`; JSON loglar (modul, yo'l, holat, davomiylik).
- Rate limit (kirish, ro'yxatdan o'tish, kod yuborish, qidiruv, checkout...); bir nechta jarayon bo'lsa Redis'da.
- Xavfsizlik sarlavhalari (CSP, nosniff, HSTS prod'da), so'rov hajmi limiti, prod'da Swagger standart o'chiq
  (sozlama bilan yoqiladi).
- Prod'da majburiy tekshiruvlar: imzo kaliti bo'sh bo'lmasin, test to'lovi o'chiq bo'lsin, kod `console` orqali
  yuborilmasin, Telegram usuli tanlansa tokeni bo'lsin, rate limit Redis'da bo'lsin — aks holda dastur ishga tushmaydi.
- Sog'liq tekshiruvlari: `live` va `ready` (baza + Redis).
- Demo ma'lumotlar yuklovchisi: 10 foydalanuvchi (hamma rollar), 3 do'kon, 10 kategoriya, 10 brend, 10 tovar
  (variantlar, rasmlar, qoldiqlar), barcha holatdagi buyurtmalar, sharhlar, tiketlar. Qayta ishga tushirilsa
  dublikat qilmaydi. **Prod bazaga hech qachon yuklanmaydi.**
- Testlar alohida test bazasida ishlaydi (asosiy bazaga tegmaydi) va muhit sozlamalariga bog'liq bo'lmasligi kerak
  (masalan, prod'dagi "to'lovsiz" rejim yoki Telegram yuborish testlarni buzmasin).

---

## 4. Frontend yuzalari

Barcha ilovalar: uch til, Telegram mavzusiga (yorug'/qorong'i) moslashadi, umumiy UI to'plami (dizayn tokenlari),
umumiy API-klient (`X-Request-Id` yuboradi, xatolarni `ApiError{status, code, module, requestId}` ga aylantiradi),
xato chiqsa foydalanuvchi kodni, modulni va so'rov ID sini ko'radi va bir tugma bilan nusxa oladi.
API'ga har doim **o'z domeni orqali** murojaat qilinadi (CORS kerak emas, cookie o'z saytiga tegishli).
Biznes mantiq frontendda bo'lmaydi.

**Telegram Mini App'lar uchun:** Telegram Web ularni iframe ichida ochadi — shuning uchun bu saytlar
`frame-ancestors 'self' https://web.telegram.org https://*.telegram.org` ruxsatini beradi, `X-Frame-Options DENY`
yubormaydi. Oddiy sayt esa iframe'ni taqiqlaydi. Asosiy tugma — Telegram MainButton, "orqaga" — tizim tugmasi.

### 4.1 Mijoz Mini App (tayyor qismlar — xuddi shunday qayta yoz)
Bosh sahifa (qidiruv, kategoriyalar, banner, bloklar) · katalog (kategoriya filtri, saralash, qidiruv) ·
tovar (7 tomon rasmlari, narx/chegirma, reyting, o'lcham/rang, sotuvchi, "savatga") · savat (do'konlar bo'yicha) ·
checkout (manzil, profil ma'lumotlari avtomatik, to'lov usuli) · buyurtmalar va buyurtma tafsiloti · profil (til,
support boti havolasi) · "parol o'rnatish" (Telegram ro'yxatdan o'tishning oxirgi qadami).
Oddiy brauzerda shaxsiy sahifalar "Telegram'da oching" deydi.

### 4.2 Sotuvchi paneli (hali yo'q — yozish kerak)
Kirish (telefon kodi; bot ichida — Telegram orqali avtomatik) · do'kon yo'q bo'lsa: ariza formasi va holati ·
tovarlar: ro'yxat, yaratish/tahrirlash, variantlar, rasm yuklash, nashr/arxiv, tarjimalar · ombor qoldiqlari va
harakatlari · buyurtmalar va holat o'zgartirish · qaytarishlar · sharhlarga javob · xodimlar · analitika.

### 4.3 Menejer paneli (hali yo'q — yozish kerak)
Kirish · sotuvchi arizalari (tasdiq/rad) · do'konlar (to'xtatish/qayta faollashtirish) · kategoriyalar va brendlar ·
tovar moderatsiyasi · foydalanuvchilar va rollar, bloklash · support tiketlari · qaytarishlar va moliya tasdig'i ·
audit jurnali va zanjir tekshiruvi · tizim holati va modullar xaritasi (faqat `ops.read`).

### 4.4 Docs
Swagger UI (`/api/v1/docs`), Telegram ichida ochila olishi uchun mos CSP bilan.

### 4.5 Telegram botlar
Mijoz boti: `/start` → Mini App tugmasi; raqam yo'q bo'lsa — kontakt tugmasi (faqat o'z raqami: `contact.user_id`
tekshiriladi) → backend'ga imzolangan so'rov → keyingi qadam. Dev'da long polling, prod'da webhook
(`https://e-com.continium.uz/tg/webhook`, maxfiy token bilan). Matnlar uch tilda.
Sotuvchi, menejer, docs botlari: kodsiz, faqat BotFather'da Mini App URL.

---

## 5. Ishga tushirish va infratuzilma

- **Hammasi Docker'da.** Servislar: PostgreSQL, Redis, MinIO (+ bir martalik bucket yaratuvchi), baza yaratuvchi
  (bir martalik), migratsiya (bir martalik; API uni kutadi), API, Celery worker, Celery beat, har bir frontend,
  Telegram bot (ixtiyoriy profil), nginx, cloudflared. Har bir servisda healthcheck.
- Tarmoqlar ajratilgan: ma'lumotlar tarmog'i (baza, Redis, MinIO) va ilovalar tarmog'i ichki (internal);
  tashqariga faqat nginx chiqadi.
- **Rejimlar qatlam-qatlam:** asos + dev (hot reload, portlar ochiq, demo ma'lumot, xat ushlagich) yoki
  asos + prod (tayyor image, restart, resurs limiti, port yopiq) + tunnel. **Hech qachon faqat asos qatlam bilan
  ishga tushirilmasin** — servislar prod sozlamalarisiz qayta yaratiladi. Buning oldini olish uchun prod serverda
  standart compose fayllari muhit o'zgaruvchilari orqali belgilansin (`COMPOSE_FILE`, `COMPOSE_PROFILES`) va
  qisqa buyruqlar (make yoki skript) bo'lsin; Windows'da make yo'qligini hisobga ol.
- **Bitta PostgreSQL, bir nechta baza:** `POSTGRES_DB` qaysi bazani ishlatishni tanlaydi —
  `sanad_prod` (faqat haqiqiy ma'lumot) yoki `sanad_dev` (demo va test). Yo'q baza ishga tushishda yaratiladi,
  migratsiyalar jadvallarni quradi. Nomi `_prod` bilan tugagan bazaga demo ma'lumot yozilmaydi.
- **nginx — bitta kirish nuqtasi, sayt Host bo'yicha tanlanadi.** U 80 (lokal) va 8081 (tunnel) portlarini tinglaydi.
  Har bir sayt `/api`, `/health`, `/media` ni o'zi beradi (umumiy qism bir marta yoziladi, hamma saytga ulanadi).
  Sotuvchi va menejer ilovalari o'z yo'li ostida ishlaydi, saytning ildizi u yerga yo'naltiradi.
  Yo'naltirishlar **nisbiy** bo'lsin (aks holda Cloudflare ortida `http://...:8081` ga ketadi).
  nginx upstream manzillarini ishga tushishda bir marta aniqlaydi — upstream qayta yaratilsa nginx ham qayta
  ishga tushsin (compose `depends_on ... restart: true`), aks holda 502.
  Haqiqiy IP faqat cloudflared'ning doimiy manzilidan kelgan `CF-Connecting-IP` dan olinadi.
- **Cloudflare Tunnel:** Cloudflare panelida har bir subdomen (`panel`, `e-com`, `seller`, `manager`, `docs`)
  bitta manzilga — `http://web:8081` ga yo'naltiriladi. cloudflared konteynerida `web` nomi nginx'ning doimiy IP
  manziliga bog'langan (extra_hosts), boshqa konteynerlarda `web` — oddiy veb ilova. nginx porti faqat 127.0.0.1 da.
- Muhit o'zgaruvchilari (asosiylari): `APP_ENV`, `JWT_SIGNING_KEY`, `POSTGRES_USER/PASSWORD/DB`,
  `MINIO_ROOT_USER/PASSWORD`, `S3_*`, `S3_PUBLIC_URL`, `CORS_ORIGINS`, `PUBLIC_WEB_URL`, `PHONE_OTP_SENDER`,
  `TELEGRAM_GATEWAY_TOKEN`, `TELEGRAM_BOT_TOKEN` (va boshqa botlar tokenlari), `TELEGRAM_WEBAPP_URL`,
  `TELEGRAM_WEBHOOK_URL/SECRET`, `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` (build paytida), `CLOUDFLARE_TUNNEL_TOKEN`,
  `PAYMENTS_SKIP_ENABLED`, `FAKE_PAYMENTS_ENABLED`, `API_DOCS_ENABLED`, `RATE_LIMIT_*`, `TRANSLATOR`,
  `ANTHROPIC_API_KEY`, `EMAIL_BACKEND`, `SMTP_*`.

---

## 6. Oldin duch kelingan tuzoqlar — takrorlama

| Tuzoq | To'g'ri yechim |
|---|---|
| `minio/minio`, `minio/mc` image'lari Docker Hub va quay.io'dan olib tashlangan | `pgsty/minio`, `pgsty/mc` (ochiq MinIO'ning community build'i); `mc` image'ida `sed` yo'q — skriptlarda oddiy shell ishlat |
| Windows checkout shell skriptlarni CRLF qiladi, Linux konteynerda yiqiladi | git atributlari bilan `*.sh` doim LF |
| Google Fonts: Manrope'ni `700;800` bilan so'rasa kengaytmasiz URL qaytaradi, Next.js 15 build yiqiladi | variable shriftni ishlat (og'irlik ko'rsatmasdan) |
| `kombu` 5.7 `packaging` ni e'lon qilmay import qiladi — prod image'da worker/beat yiqiladi | `packaging` ni bog'liqliklarga aniq qo'sh |
| Prod'da "tizim xaritasi" 404 bo'lgani uchun admin sahifasi butunlay xato berdi | prod'da ruxsat bilan och; frontend bir blok yiqilsa butun sahifani yiqitmasin |
| Ikki branch'da bir xil raqamli migratsiya | migratsiyalar bitta zanjir, bitta head; merge'dan keyin tekshir |
| Konflikt belgilari (`<<<<<<<`) commit qilinib qolgan | commit'dan oldin konflikt belgilarini qidir |
| Docker Desktop tarmog'i "socket forbidden" bilan qotib qoladi | Docker Desktop'ni qayta ishga tushir (yoki `winnat` ni qayta ishga tushir) |
| Faqat asos compose fayli bilan bot ishga tushirilib, butun stek dev sozlamasiga tushib qoldi | 5-bo'limdagi qoida |
| Telegram webhook o'rnatishda "Failed to resolve host" | domenning DNS yozuvi (A/AAAA) Cloudflare'da proxied holatda borligini tekshir |

---

## 7. Qurish tartibi (har bosqich: test → ishga tushirib tekshirish → commit)

1. **Poydevor:** backend karkasi (sozlamalar, baza, xatolar formati, loglar, request id, xavfsizlik sarlavhalari,
   health), modul ro'yxati va chegaralar tekshiruvi, Docker stek (asos/dev/prod), nginx, CI.
2. **Identity:** telefon kodi, parol, sessiyalar, RBAC, rate limit, birinchi admin buyrug'i.
3. **Do'konlar va katalog:** arizalar, do'konlar, xodimlar, kategoriyalar, brendlar, tovarlar, variantlar, media.
4. **Tarjima, qidiruv, vitrina.**
5. **Savat, checkout, to'lov (test + "to'lovsiz"), ombor rezervi, buyurtma holatlari, qaytarishlar.**
6. **Sharhlar, bildirishnomalar, analitika, support, audit, platforma.**
7. **Telegram:** Mini App orqali kirish (bir nechta bot), mijoz boti, mijoz Mini App'i.
8. **Sotuvchi paneli** (4.2), keyin **menejer paneli** (4.3).
9. **Prod:** ikki baza, Cloudflare Tunnel, subdomenlar, botlar, demo'siz prod baza, birinchi super admin.
10. **Keyin:** haqiqiy to'lov provayderlari, bazaning zaxira nusxasi, monitoring, yuklama va xavfsizlik testlari,
    sotuvchilarga to'lov, mobil ilovalar.

**Tayyorlik mezoni:** sotuvchi Telegram orqali kirib, ariza beradi; menejer tasdiqlaydi; sotuvchi rasmli tovar
qo'shib nashr qiladi; xaridor Mini App'da topib buyurtma beradi; sotuvchi buyurtmani ko'rib "yuborildi" qiladi;
qoldiq kamayadi — va bularning hammasi `https://*.continium.uz` da ishlaydi.
