# GIFT BATTLE

**Telegram-native, free-to-play collectible and case battle platform.**

No deposits, payment processing, cash wagering or cash-out. Real Telegram Gifts and in-game virtual collectibles are separate asset classes; real gifts are never used as battle stakes.

## Workspace
- `apps/miniapp` — React + Vite Telegram Mini App.
- `apps/api` — Fastify API, Prisma and PostgreSQL.
- `apps/admin` — separate private administrator console.
- `packages/shared` — shared TypeScript contracts.
- `docs/PROJECT_SPEC.md` — complete product scope.
- `docs/DELIVERY_STATUS.md` — implemented and pending work.
- `docs/ADMIN_SECURITY.md` — sole-admin security model.

## Current implementation
- Telegram Mini App initData HMAC verification.
- Daily free case opening with published drop odds and persistent inventory.
- Daily login gift and XP progression.
- Server-side upgrader and multi-item contracts.
- Battle rooms, join/ready flow and server-resolved round results.
- Telegram bot webhook: /start, /help and owner-only /admin.
- Private admin metrics, cases, battles, players, inventory, economy and audit views.

## Local setup
Requires Node.js 20.11+, pnpm 10.6.0 and Docker (for the local database).

```bash
pnpm install
cp .env.example .env
docker compose up -d db
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Mini App: http://localhost:5173  
Admin UI: http://localhost:5174 (must be opened inside Telegram to receive signed initData)  
API health: http://localhost:4000/api/health

## Telegram setup
1. Create a bot with BotFather and set `TELEGRAM_BOT_TOKEN`.
2. Configure Mini App URL in BotFather and set `MINI_APP_URL`.
3. Configure the admin app URL as `ADMIN_APP_URL`.
4. Generate a long random webhook secret and set `TELEGRAM_WEBHOOK_SECRET`.
5. Set webhook to `https://YOUR_API_HOST/api/telegram/webhook`, passing the secret through Telegram's `secret_token` parameter.
6. Set `ADMIN_TELEGRAM_USERNAME=SingularityCode` and the verified numeric `ADMIN_TELEGRAM_ID`. Production admin access fails closed without the numeric ID.
7. Set `WEB_ORIGIN` and `ADMIN_ORIGIN` to the exact deployed HTTPS origins.

Never commit .env files, bot tokens, webhook secrets or credentials.

## Important boundaries
- All case openings and reward outcomes are server-authoritative.
- Inventory mutations use database transactions and idempotency keys.
- Only virtual items can be consumed by the upgrader and contracts.
- Battle participants do not stake owned items; results award XP only.
- Admin write actions remain disabled until a specific transactional audit handler is implemented.
- Real Telegram Gift ownership and transfer require supported Telegram verification and are not simulated by the virtual inventory.

## CI
GitHub Actions runs Prisma client generation, TypeScript checks and workspace builds on pushes and pull requests.
