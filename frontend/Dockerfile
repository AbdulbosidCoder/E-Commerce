# Ikkala ilova uchun bitta Dockerfile: --build-arg APP=web yoki APP=seller
FROM node:20-alpine AS base
RUN corepack enable
WORKDIR /repo

# Paketlar faqat pnpm-lock.yaml o'zgarganda qayta yuklanadi va ikkala ilovaga umumiy.
FROM base AS deps
# Sekin internetda katta paket yarim yo'lda uzilib, boshidan boshlanmasin.
ENV npm_config_fetch_timeout=600000 npm_config_fetch_retries=5
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch

FROM deps AS build
COPY . .
RUN pnpm install --offline --frozen-lockfile
ARG APP
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter "@sanad/${APP}" build

FROM node:20-alpine AS runtime
ARG APP
ENV NODE_ENV=production APP=${APP} HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=build --chown=node:node /repo/apps/${APP}/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/${APP}/.next/static ./apps/${APP}/.next/static
USER node
HEALTHCHECK --interval=15s --timeout=3s --retries=5 \
  CMD wget -qO- "http://127.0.0.1:${PORT}${HEALTH_PATH:-/}" >/dev/null || exit 1
CMD ["sh", "-c", "node apps/${APP}/server.js"]
