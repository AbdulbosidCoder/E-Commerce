# Frontend (TypeScript + Next.js), iPhone uchun moslangan

- `apps/web` — xaridor, `apps/seller` — sotuvchi paneli.
  - `app/` — faqat manzillar, `screens/` — ekranlarning o'zi.
- `packages/api-client` — serverga so'rovlar (React'siz: mobil ilovada ham ishlaydi).
- `packages/i18n` — matnlar o'zbek, rus va ingliz tilida. Matnni kodga yozmang, shu yerga qo'shing.
- `packages/ui` — ranglar, tugmalar, umumiy qismlar. Ranglar `src/tokens.ts` da.

Mobil ilova (React Native / Expo) qilinganda `api-client` va `i18n` o'zgarishsiz ishlatiladi.

Tekshirish: `npx pnpm@9.15.4 install`, keyin `npx pnpm@9.15.4 typecheck`, `lint`, `test`
