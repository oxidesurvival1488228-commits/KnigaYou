# GIFT BATTLE — Product & Technical Specification

**Version:** 1.0 · **Edition:** Maximum · **Status:** Approved baseline

## 1. Product and boundaries
GIFT BATTLE is a free-to-play Telegram Mini App for collectible gifts, case opening, competitive battles and social progression. The bot handles launch links, invitations and notifications; the Mini App is the primary product.

No deposits, payment processing, paid attempts, cash wagering or cash-out. Virtual items exist only in the platform ledger. Real Telegram Gifts are a separate asset class, with ownership and transfers verified through supported Telegram mechanisms. Real gifts are never staked, pooled, consumed by random games or silently converted into virtual items.

## 2. Client surfaces
### Mini App
Mobile-first responsive interface; Telegram theme/viewport integration; reduced-motion support; dark premium design with restrained gold and liquid-glass surfaces. Main navigation: Home, Cases, Battles, Upgrader, Inventory, Profile. Secondary areas: Contracts, Jackpot, Giveaways, Missions, Season Pass, Friends, Clans, Leaderboard, History and Settings.
### Bot
Open Mini App, help, account utilities, battle invitations, result notifications and opt-in reminders.
### Admin panel
Separate protected web app with RBAC, case/drop-table management, item catalogue, battle monitoring, moderation, events, analytics and immutable audit log.

## 3. Game modes
- **Case Opening:** catalogue, categories, published odds, free daily cases, mission/level rewards, single and multi-open, history. Server selects result before client animation. Every opening stores case and odds version.
- **Case Battle:** public/private rooms; 1v1, 2v2, 3v3, 4v4 and FFA; multiple rounds; ready checks; invitations; reconnect; spectators; server-side scoring; documented tie-breaker; atomic idempotent settlement. Real Telegram Gifts are excluded from stakes and banks.
- **Upgrader:** select eligible virtual source and target items; show probability and result preview; server validates ownership and resolves attempt transactionally; cooldowns, history and configurable limits. Real gifts cannot be consumed.
- **Contracts:** combine eligible virtual items into one output; published pool/odds; atomic consumption and issuance.
- **Jackpot:** free event mode funded only by allocated virtual rewards; no paid entry, monetary stake or real-gift contribution.
- **Giveaways:** free admin/event distributions with eligibility, entry cap, schedule, public result and audit record.
- **Tower:** sequential challenge with virtual rewards, documented rules and server-authoritative state.
- **Crash:** optional free simulation using non-transferable score points only; disabled until separately approved.
- **Daily Spin:** free daily reward wheel with server-side cooldown and published odds.
- **Duel:** quick matchmaking with free challenge rules and rating.

## 4. Collection and social
Inventory, item rarity, ownership history, virtual-item trade with dual confirmation and atomic settlement, verified real-gift display, friends, invitations, clans, XP, levels, achievements, seasonal leaderboard, free season pass, missions, reports, blocks and moderation.

Internal marketplace may list virtual items only; it has no cash or payment functions. Never claim ownership of a real Telegram Gift without external verification.

## 5. Item model
Item definitions include stable ID/version, asset class (VIRTUAL or TELEGRAM_GIFT), name, description, media, rarity, collection and eligibility flags. Owned instances have unique ID, owner, definition/version, origin, timestamp, status and immutable ownership events. Asset-class rules are enforced by backend services.

## 6. Backend domains
Identity/Telegram auth; profiles; catalogue; cases/drop tables; free rewards/cooldowns; inventory ledger; case opening; battles/matchmaking/settlement; upgrader; contracts; events/giveaways/seasons; friends/clans; moderation; administration/RBAC/audit; analytics.

## 7. Integrity and fairness
Verify Telegram Mini App initData server-side; never trust client user IDs. Use cryptographically secure server randomness. Version published odds/rules. Record inputs, result, version and timestamps. Consider commit-reveal fairness proofs. Use DB transactions and row-level locking for inventory. Idempotency keys for openings, trades, rewards and battle settlement. Prevent duplicate ownership and replay. Reconnect restores authoritative state. Admin changes require permissions and audit.

## 8. Suggested stack
React + TypeScript + Vite; custom design system and Framer Motion; official Telegram WebApp API; Node.js + Fastify; PostgreSQL + Prisma; WebSocket; Redis/queues when needed; Vitest, API integration tests and Playwright; GitHub Actions.

## 9. Initial API surface
GET /api/health; GET /api/catalog/cases; GET /api/catalog/items; GET /api/me; GET /api/inventory; POST /api/cases/:caseId/open; POST /api/battles; POST /api/battles/:battleId/join; POST /api/battles/:battleId/ready; GET /api/battles/:battleId; WS /ws. Protected routes require verified Telegram authentication.

## 10. Delivery phases
1. Repository and Mini App foundation.
2. Telegram authentication and PostgreSQL.
3. Catalogue, items, inventory and free rewards.
4. Case opening and fairness records.
5. Battle engine and settlement.
6. Upgrader and contracts.
7. Events, giveaways, missions and progression.
8. Friends, clans, trading and moderation.
9. Admin panel, RBAC and audit.
10. Real Telegram Gift display/transfer integration.
11. Security review, load tests and launch readiness.

## 11. Definition of done
Responsive accessible UI; backend validation; persistent state; replay-safe operations; tested permissions; failure-path tests; updated docs; no hidden payment or cash-value mechanic.
