# Delivery status

Implemented: Telegram Mini App authentication, sole-admin access policy, PostgreSQL/Prisma data model, seeded virtual catalogue, daily free case opening with published weighted odds, persistent inventory and ledger, server-side upgrader, Telegram bot webhook commands, battle rooms with ready checks and server-resolved round results, admin metrics and protected read APIs.

Still required before production: provision PostgreSQL, run migrations and seed, configure Telegram bot token/webhook secret/Mini App URL, set the immutable numeric ID of @SingularityCode, deploy API and Mini App, and run integration/load/security tests. Battle results currently award XP only; they do not use player-owned items as stakes. No payment, deposit, cash-out or paid wagering system exists.

Run: `pnpm install`; `pnpm --filter @gift-battle/api db:generate`; `pnpm --filter @gift-battle/api db:migrate`; `pnpm --filter @gift-battle/api db:seed`; `pnpm dev`.
