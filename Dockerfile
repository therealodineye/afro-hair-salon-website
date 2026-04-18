# ── Stage 1: Install all dependencies ────────────────────────────────────────
FROM node:20-alpine AS deps
WORKDIR /app

# Required for native modules (libsql, etc.)
RUN apk add --no-cache libc6-compat openssl

COPY package*.json ./
# Install ALL deps (including devDeps needed for prisma generate + tsx seed)
RUN npm ci

# ── Stage 2: Generate Prisma client + Build Next.js ───────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app

RUN apk add --no-cache libc6-compat openssl

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Generate the Prisma client (writes to src/generated/prisma/)
RUN npx prisma generate

# Build Next.js — no DB connection needed because the home page is force-dynamic
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ── Stage 3: Production image ──────────────────────────────────────────────────
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN apk add --no-cache libc6-compat openssl

# Non-root user for security
RUN addgroup --system --gid 1001 nodejs && \
    adduser  --system --uid 1001 nextjs

# Persistent data directory (SQLite database lives here)
RUN mkdir -p /data && chown nextjs:nodejs /data

# ── Copy built artifacts ──
COPY --from=builder --chown=nextjs:nodejs /app/.next           ./.next
COPY --from=builder --chown=nextjs:nodejs /app/public        ./public
COPY --from=builder --chown=nextjs:nodejs /app/package.json    ./package.json

# node_modules (includes prisma CLI, tsx, and all runtime deps)
COPY --from=builder --chown=nextjs:nodejs /app/node_modules    ./node_modules

# Prisma schema + migrations + Prisma 7 config (needed by migrate deploy at startup)
COPY --from=builder --chown=nextjs:nodejs /app/prisma          ./prisma
COPY --from=builder --chown=nextjs:nodejs /app/prisma.config.ts ./prisma.config.ts
COPY --from=builder --chown=nextjs:nodejs /app/tsconfig.json   ./tsconfig.json

# Generated Prisma client (written to src/generated/ by prisma generate)
COPY --from=builder --chown=nextjs:nodejs /app/src/generated   ./src/generated

# RAG knowledge base markdown files
COPY --from=builder --chown=nextjs:nodejs /app/data            ./data

# Entrypoint script
COPY --chown=nextjs:nodejs docker-entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

USER nextjs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD wget -qO- http://localhost:3000/ || exit 1

ENTRYPOINT ["/entrypoint.sh"]
