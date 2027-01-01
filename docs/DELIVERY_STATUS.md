# Delivery status — 2027-01-01

## Implemented in repository
- React/Vite Telegram Mini App and separate admin application.
- Telegram WebApp initData HMAC verification middleware.
- Sole admin allowlist: @SingularityCode, with mandatory immutable numeric Telegram ID in production.
- PostgreSQL Prisma models for users, item definitions, owned items, ledger, case definitions, free claims, audit logs and battle rooms/participants.
- Seed catalogue with virtual items and three free daily cases with explicit weighted drop tables.
- Authenticated profile and inventory APIs.
- Idempotent daily free case opening, server-side cryptographic weighted selection, persistent inventory and ledger event.
- Server-side upgrader attempt with virtual-item-only restrictions, probability cap, atomic source consumption and reward creation.
- Battle room creation, public lobby listing, joining, ready toggle and room state reads.
- Admin metrics, player, case, battle and audit read APIs, protected by sole-admin middleware.

## Not yet production-ready
- PostgreSQL has not been provisioned or migrated in this environment.
- Run Prisma generate/migrate/seed after configuring DATABASE_URL.
- Real Telegram BotFather token, numeric Telegram ID for @SingularityCode, Mini App URL and hosting variables must be supplied by the owner.
- Battle live round orchestration, websocket reconnect, score settlement and spectator streaming remain to implement.
- Contracts, marketplace/trading, clans/friends, giveaways, missions, season pass and notification bot remain planned.
- No payment, deposit, cash-out or paid wagering features exist by design.
- Admin destructive operations remain disabled until each action has transactional audit handling.

## Run locally
1. Copy .env.example to .env and configure DATABASE_URL and TELEGRAM_BOT_TOKEN.
2. Install with pnpm install.
3. Run pnpm --filter @gift-battle/api db:generate.
4. Run pnpm --filter @gift-battle/api db:migrate.
5. Run pnpm --filter @gift-battle/api db:seed.
6. Run pnpm dev.
