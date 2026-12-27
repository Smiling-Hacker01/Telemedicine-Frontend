# Production image for the Divish Telemedicine web app (Next.js standalone).
#
#   docker build \
#     --build-arg NEXT_PUBLIC_APP_URL=https://app.example.com \
#     --build-arg NEXT_PUBLIC_WS_BASE_URL=wss://api.example.com \
#     -t divish-web .
#
# NEXT_PUBLIC_ values are written into the browser code at build time, so
# they are build arguments; changing one means building again. The server's
# own settings (API_BASE_URL, CSP_CONNECT_ORIGINS, SESSION_COOKIE_SECURE, the
# Upstash pair when several instances run, and the same NEXT_PUBLIC_ values)
# are given when the container starts.

# Stage 1: dependencies
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# Stage 2: build
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ARG NEXT_PUBLIC_APP_URL
ARG NEXT_PUBLIC_WS_BASE_URL
ARG NEXT_PUBLIC_SMS_ENABLED=false
ENV NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL} \
    NEXT_PUBLIC_WS_BASE_URL=${NEXT_PUBLIC_WS_BASE_URL} \
    NEXT_PUBLIC_SMS_ENABLED=${NEXT_PUBLIC_SMS_ENABLED} \
    NEXT_TELEMETRY_DISABLED=1

RUN test -n "$NEXT_PUBLIC_APP_URL" && test -n "$NEXT_PUBLIC_WS_BASE_URL" \
    || { echo "Build arguments NEXT_PUBLIC_APP_URL and NEXT_PUBLIC_WS_BASE_URL are required" >&2; exit 1; }
# The build never calls the backend; the address only has to be valid.
RUN API_BASE_URL=http://backend.invalid npm run build

# Stage 3: runtime
FROM node:22-alpine AS runner
WORKDIR /app

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 divish -G nodejs

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3001 \
    HOSTNAME=0.0.0.0

COPY --from=builder --chown=divish:nodejs /app/.next/standalone ./
COPY --from=builder --chown=divish:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=divish:nodejs /app/public ./public

USER divish
EXPOSE 3001

HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:3001/icon.svg || exit 1

CMD ["node", "server.js"]
