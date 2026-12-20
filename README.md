# Sanad — internet-do'kon

Bitta sotuvchi, ko'p xaridor. Hammasi kompyuterda, Docker ichida ishlaydi, tashqi servis kerak emas.

## Ishga tushirish

```
docker compose up -d --build
docker compose exec backend python manage.py seed_demo   # ixtiyoriy: namuna tovarlar
```

| Nima | Manzil |
|---|---|
| Xaridor | http://localhost:8080 |
| Sotuvchi paneli | http://localhost:8080/seller |
| Swagger (API) | http://localhost:8080/api/docs/ |

## Akkauntlar

Kirish: telefon raqam + parol. Raqam yangi bo'lsa, ism va familiya so'raladi va xaridor akkaunti ochiladi.
Sotuvchi ham shunday akkaunt, faqat unda sotuvchi huquqi bor. Huquq faqat shu buyruq bilan beriladi:

```
docker compose exec backend python manage.py account +998901234567 --seller --first-name Ali --last-name Valiyev
```

Parolni buyruqning o'zi so'raydi. Raqam bor bo'lsa, shu buyruq parolni almashtiradi (parol unutilganda ham shu).

To'xtatish: `docker compose down` (ma'lumot saqlanadi). `down -v` yozmang: u bazani o'chiradi.

## iPhone'da ochish

1. `.env` da `BIND_HOST=0.0.0.0` qiling va `docker compose up -d` ni qayta bering.
2. iPhone'ni shu Wi-Fi'ga ulang va `http://KOMPYUTER_IP:8080` ni oching (IP: `ipconfig` -> IPv4).

**Internetga chiqarishdan oldin:** HTTPS manzil oching, `.env` da `COOKIE_SECURE=1` qiling va zaxira nusxani yoqing.
Telefon raqam hozir SMS bilan tasdiqlanmaydi: birov boshqaning raqamini yozib ro'yxatdan o'tishi mumkin.

## Papkalar

| Papka | Vazifasi |
|---|---|
| `backend` | Django API, rasmlar `backend/media` da |
| `frontend` | Xaridor (`apps/web`) va sotuvchi (`apps/seller`) panellari |
| `nginx` | Yagona kirish eshigi, rasmlarni tarqatadi |
| `redit` | Redis: tovarlar ro'yxati keshi |
| `tg_bot` | Telegram Mini App botlari (token berilganda yoqiladi) |
| `docs` | Maqsad va reja |

## Keyin qo'shiladi

Raqamni tasdiqlash, zaxira nusxa, S3, domen va CORS, Telegram botlarni ulash, to'lov tizimlari.
