# GIFT BATTLE API

Fastify API + Prisma/PostgreSQL. Authenticated endpoints require Telegram Mini App initData in x-telegram-init-data. Public endpoints: /api/health, /api, /api/catalog/cases, /api/catalog/items. See ../../docs/DELIVERY_STATUS.md for setup and implemented domains.

Database commands: pnpm db:generate, pnpm db:migrate, pnpm db:seed.
