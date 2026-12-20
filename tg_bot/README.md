# Telegram botlar (aiogram)

Chat bot emas: `/start` va menyu tugmasi faqat Mini App'ni ochadi. Xaridor va sotuvchi uchun alohida bot.

Yoqish (token va HTTPS manzil tayyor bo'lganda):
1. `.env` da `BUYER_BOT_TOKEN`, `BUYER_APP_URL`, `SELLER_BOT_TOKEN`, `SELLER_APP_URL` ni to'ldiring.
2. `docker compose --profile bot up -d --build`

Telegram faqat `https://` manzilni ochadi, shuning uchun bot domen ulangandan keyin ishlaydi.

Tokenlarni `backend` ham o'qiydi: u Telegram yuborgan imzoni shu token bilan tekshiradi. Odam Telegram ichida
bir marta raqam va parol bilan kirsa, keyingi safar parol so'ralmaydi. "Chiqish" bosilsa, bu bekor bo'ladi.
