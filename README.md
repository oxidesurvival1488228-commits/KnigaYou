# GIFT BATTLE

**Telegram-native free-to-play case battle platform.**

GIFT BATTLE combines case opening, multiplayer battles, upgrader, contracts, jackpot, giveaways, inventory, trading, clans, progression and administration.

> No deposits, payment processing, cash wagering or cash-out. Real Telegram Gifts and in-game virtual collectibles are separate asset classes. Real gifts are never used as battle stakes.

## Workspace
- `apps/miniapp` — React + Vite Telegram Mini App.
- `apps/api` — Fastify API.
- `packages/shared` — shared domain contracts.
- `docs/PROJECT_SPEC.md` — product and technical specification.

## Run locally
Requires Node.js 20.11+ and pnpm 10+.

```bash
pnpm install
cp .env.example .env
pnpm dev
```

Mini App: http://localhost:5173 · API: http://localhost:4000/api/health

## Roadmap
- [x] Monorepo foundation and responsive Mini App shell
- [x] API foundation and shared contracts
- [x] Product specification
- [ ] Telegram initData verification and PostgreSQL persistence
- [ ] Inventory ledger and free reward grants
- [ ] Server-authoritative case opening
- [ ] Multiplayer battle state machine and atomic settlement
- [ ] Upgrader, contracts, events and social systems
- [ ] Admin panel, RBAC and audit log
- [ ] Real Telegram Gift integration via supported Telegram methods
- [ ] Security, fairness and load testing

## Engineering rules
1. Server-authoritative game outcomes.
2. Never trust client-supplied values, odds, ownership or winners.
3. Inventory mutations are transactional and idempotent.
4. Real gifts and virtual items remain separate.
5. Every admin mutation is permission-checked and audited.
6. No payment rails, deposits, cash stakes or cash-out.

Private project. All rights reserved.

## Admin console

- Admin UI: `apps/admin` (Vite, port 5174).
- Admin API: `/api/admin/*`, protected by signed Telegram Mini App initData.
- Sole permitted account: `@SingularityCode`.
- Production additionally pins `ADMIN_TELEGRAM_ID` to the immutable numeric Telegram user ID. Without it, admin access fails closed.
- Read `docs/ADMIN_SECURITY.md` before deployment.

Run the admin UI with `pnpm dev:admin`. It must be opened through a Telegram Mini App launch context; a normal browser tab has no trusted Telegram initData.
