#!/bin/sh

echo "==> Running database migrations..."
node node_modules/prisma/build/index.js db push --skip-generate --accept-data-loss
if [ $? -ne 0 ]; then
  echo "WARNING: Migration failed, continuing anyway..."
fi

echo "==> Checking if seed is needed..."
USER_COUNT=$(node -e "
const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
p.user.count()
  .then(n => { process.stdout.write(String(n)); return p.\$disconnect(); })
  .catch(() => { process.stdout.write('0'); return p.\$disconnect(); });
" 2>/dev/null || echo "0")

if [ "$USER_COUNT" = "0" ]; then
  echo "==> Seeding database..."
  node prisma/seed.js || echo "WARNING: Seed failed, continuing anyway..."
else
  echo "==> Database already has ${USER_COUNT} user(s), skipping seed."
fi

echo "==> Starting Next.js server..."
exec node server.js
