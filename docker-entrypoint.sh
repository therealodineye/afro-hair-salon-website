#!/bin/sh
set -e

echo ""
echo "╔══════════════════════════════════════════╗"
echo "║     Constance's Hair Art — Starting up   ║"
echo "╚══════════════════════════════════════════╝"
echo ""

cd /app

# ── 1. Run database migrations ────────────────────────────────────────────────
echo "▸ Running database migrations..."
npx prisma migrate deploy
echo "  Migrations complete."

# ── 2. Seed on first boot (flag file in the persisted /data volume) ───────────
if [ ! -f /data/.seeded ]; then
  echo "▸ First boot — seeding database..."
  # tsx is available from devDependencies copied to the image
  npx tsx prisma/seed.ts
  touch /data/.seeded
  echo "  Database seeded."
  echo ""
  echo "  ⚠  Default admin credentials:"
  echo "     username: constance"
  echo "     password: constance2024"
  echo "  ⚠  Change the password immediately after first login!"
  echo ""
else
  echo "▸ Database already seeded, skipping."
fi

# ── 3. Start Next.js ──────────────────────────────────────────────────────────
echo "▸ Starting Next.js on port 3000..."
exec npm start
