# Sanad — Maqsad (Goal)

> Bu fayl loyiha **nima uchun** qurilayotgani va **qachon tayyor** hisoblanishini aytadi.
> Qanday qurish — `sanad-build-prompt.md` da. Ikkalasi birga o'qiladi; ziddiyat bo'lsa, shu fayl ustun.

---

## 1. Asosiy maqsad

O'zbekistondagi sotuvchilar va xaridorlarni **Telegram orqali** bog'laydigan ko'p sotuvchili internet-do'kon yaratish:
sotuvchi do'kon ochib tovar qo'ya oladi, xaridor Telegram'dan chiqmasdan topib buyurtma bera oladi,
platforma jamoasi esa hammasini bitta panel orqali boshqaradi. Uch tilda: o'zbek, rus, ingliz.

## 2. Loyiha egasi uchun maqsad

- Loyihani **o'zi tushunadigan** va **o'zi o'zgartira oladigan** bo'lishi: tuzilma egasining arxitekturasi bo'yicha,
  har bir papkada qisqa o'zbekcha izoh, oddiy va tushunarli kod.
- Har bir qadam ko'rinib turishi: bosqichlar kichik, har biri tekshirilgan va alohida commit qilingan.
- Hech narsa "faqat AI tushunadigan" bo'lmasligi.

## 3. Birinchi bosqichning maqsadi (hozirgi ustuvorlik)

**Sotuvchi uchun to'liq ishlaydigan zanjir, haqiqiy domenda:**

1. Sotuvchi sotuvchi botini ochadi va Telegram orqali (yoki telefon kodi bilan) tizimga kiradi.
2. Do'koni bo'lmasa — ariza beradi va holatini ko'radi.
3. Menejer menejer botida arizani ko'rib **tasdiqlaydi**; kategoriya va brendlarni qo'shadi.
4. Sotuvchi tovar yaratadi: nom, tavsif, narx, o'lcham/rang variantlari, rasmlar → **nashr qiladi**.
5. Sotuvchi ombordagi qoldiqni kiritadi.
6. Xaridor mijoz botida tovarni topadi, savatga qo'shadi, **buyurtma beradi** (hozircha to'lovsiz rejim).
7. Sotuvchi buyurtmani ko'radi va holatini "yuborildi" ga o'zgartiradi; qoldiq kamayadi.
8. Hammasi `https://*.continium.uz` da, Telegram ichida ishlaydi.

## 4. Muvaffaqiyat mezonlari (qachon "tayyor")

| Mezon | Qanday tekshiriladi |
|---|---|
| 3-bo'limdagi zanjir boshidan oxirigacha o'tadi | haqiqiy domenda, haqiqiy Telegram botlar bilan qo'lda sinab ko'riladi |
| Prod bazada demo ma'lumot yo'q, faqat haqiqiy ma'lumot | prod bazani tekshirish |
| Beshala domen ochiladi, sog'liq tekshiruvi `ok` | `panel`, `e-com`, `seller`, `manager`, `docs` |
| Barcha testlar o'tadi | backend, frontend, bot testlari |
| Sir (token, parol) repozitoriyga tushmagan | commit'larni tekshirish |
| Egasi istalgan papkani ochib, u nima qilishini izohdan tushunadi | egasi o'zi tasdiqlaydi |

## 5. Keyingi maqsadlar (birinchi bosqichdan keyin)

1. **Haqiqiy to'lov:** Payme, Click, Uzcard, Humo; "to'lovsiz" rejim o'chiriladi.
2. **Ishonchlilik:** bazaning kunlik zaxira nusxasi va tiklashni sinash, monitoring va ogohlantirishlar.
3. **Sotuvchilarga pul o'tkazish** (komissiyadan keyin).
4. Sotuvchi paneli to'liq: analitika, qaytarishlar, sharhlarga javob, xodimlar, tarjimalar.
5. Menejer paneli to'liq: moderatsiya, foydalanuvchilar, support, audit, moliya tasdiqlari.
6. Xavfsizlik va yuklama sinovlari; 2FA.
7. Mobil ilovalar (Android/iOS).

## 6. Maqsad EMAS (hozircha qilinmaydi)

- Haqiqiy pul bilan savdo — to'lov provayderi bilan shartnoma bo'lmaguncha.
- Mikroservislarga bo'lish — bitta modulli backend yetarli.
- Mobil ilovalar — Telegram Mini App birinchi o'rinda.
- Murakkab dizayn tajribalari — avval ishlaydigan zanjir, keyin chiroy.

## 7. Cheklovlar

- Server — egasining Windows kompyuteri, Docker Desktop orqali; HTTPS — Cloudflare Tunnel orqali (port ochilmaydi).
- Byudjet minimal: bepul yoki arzon xizmatlar (MinIO o'zimizda, Cloudflare bepul tarif, Telegram Gateway — kod uchun sentlar).
- Asosiy foydalanuvchilar telefon va Telegram'dan foydalanadi — hamma narsa mobil uchun qulay bo'lishi kerak.
- Ma'lumotlar xavfsizligi: shaxsiy ma'lumotlar (telefon, manzil) faqat kerakli rollarga ko'rinadi, har bir muhim
  amal audit jurnaliga yoziladi.
