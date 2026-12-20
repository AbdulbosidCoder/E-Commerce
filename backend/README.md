# Backend (Django + DRF)

- `config/` — sozlamalar va asosiy manzillar.
- `apps/core/` — umumiy narsalar: xato formati, sahifalash, sog'liq tekshiruvi.
- `apps/accounts/` — akkaunt, parol, sessiya, Telegram orqali kirish, sotuvchi huquqi.
- `apps/catalog/` — kategoriya, tovar, variant (o'lcham/rang/narx/qoldiq), rasmlar.
- `apps/orders/` — buyurtma berish va holatlari.
- `media/` — yuklangan rasmlar. Keyin S3 ga o'tkaziladi.

Har bir ilovada: `models.py` (jadvallar), `services.py` (qoidalar), `views.py` (API), `serializers.py` (kirish/chiqish).
Qoidani o'zgartirish kerak bo'lsa, `services.py` dan boshlang.

Har bir yangi endpoint standart holatda yopiq (kirish kerak). Sotuvchiniki: `permission_classes = [IsSeller]`,
hammaga ochig'i: `PublicView`. Buni `test_every_private_address_is_closed` testi tekshiradi.

Testlar: `docker compose run --rm backend pytest`
Jadval o'zgarsa: `docker compose run --rm -v ./backend:/app backend python manage.py makemigrations`
