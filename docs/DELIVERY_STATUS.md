# Delivery status — 2027-01-01

## Implemented
- Telegram Mini App with Home, Cases, Battles, Upgrader, Inventory and Profile screens.
- Dedicated administrator application with protected live views.
- Telegram Mini App initData HMAC validation; no client-supplied identity is trusted.
- Sole administrator policy: @SingularityCode plus immutable numeric ID in production.
- PostgreSQL Prisma models for users, items, owned inventory, ledger, case odds, free claims, battle rooms, participants and per-round results.
- Seeded virtual catalogue and three free daily cases with published weighted odds.
- Daily free case opening, daily login reward and XP grants.
- Upgrader: server-side probability, virtual-only restrictions, atomic consumption and reward.
- Contracts: combine 3–5 virtual items into a higher-score virtual item, atomically.
- Battles: create room, join, ready, server-side random rounds, scoring and winner selection. Winners receive XP; no items are staked.
- Telegram bot webhook: /start, /help, /admin (owner allowlist).
- Admin overview, case catalogue, battle list, players, inventory aggregation, ledger and audit read APIs.
- GitHub Actions CI for Prisma generation, TypeScript and workspace builds.

## Pending before production
- Provision a hosted PostgreSQL database and apply migrations/seed.
- Configure bot token, webhook secret, Mini App URL, admin app URL, allowed origins and Telegram webhook.
- Set and verify the numeric Telegram ID for @SingularityCode.
- Deploy API, Mini App and admin app to HTTPS hosting.
- Complete security review, concurrency/load tests and real Telegram Gift integration.
- Implement remaining social/event systems: trading, friends, clans, giveaways, missions, seasonal progression, leaderboards and notifications.
- Add battle live updates/reconnect UX and additional audited admin write operations (case edits, odds editing and moderation tooling expansion).

No payment, deposits, cash-out or paid wagering features are implemented.
