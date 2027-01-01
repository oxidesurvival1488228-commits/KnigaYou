# Administrator access policy

The sole administrator account is **@SingularityCode**. There are no additional administrator roles.

## Enforcement
- Every admin endpoint requires Telegram Mini App `initData` HMAC verification on the API server.
- The verified Telegram username must match `ADMIN_TELEGRAM_USERNAME` (defaults to `SingularityCode`).
- Production additionally requires `ADMIN_TELEGRAM_ID`, the immutable numeric Telegram user ID. Production access fails closed if it is missing or does not match.
- No client role, query parameter, local storage value or request body can grant privileges.
- The admin panel is opened from the bot using `/admin`; the bot checks the same username and numeric ID.
- The sole admin account is protected from being banned through the moderation endpoint.
- Known banned accounts are rejected by the API authentication hook.

## Required production environment
```env
TELEGRAM_BOT_TOKEN=...
TELEGRAM_WEBHOOK_SECRET=...
ADMIN_TELEGRAM_USERNAME=SingularityCode
ADMIN_TELEGRAM_ID=<verified numeric Telegram user ID>
ADMIN_APP_URL=https://your-admin-app.example
NODE_ENV=production
```

Never commit bot tokens, webhook secrets or numeric account identifiers. Confirm the numeric ID from a trusted Telegram update or bot interaction before production activation.

## Audited administrative operations
- Enable/disable a case and update its drop table through a versioned odds update.
- Ban/unban players.
- Grant virtual collectibles to a player.
- Cancel a battle that has not started.
- Read player, case, battle, inventory, economy and audit data.

Each implemented mutation runs in a database transaction and creates an audit record. Unimplemented operations return an explicit error and do not pretend to succeed.

## Deployment checklist
1. Set the numeric Telegram ID belonging to @SingularityCode.
2. Set `ADMIN_APP_URL` to the deployed HTTPS admin app.
3. Configure the Telegram webhook secret.
4. Open the bot and send `/admin` from the owner account.
5. Verify another Telegram account receives access denied.
6. Verify all admin mutations create audit records.
