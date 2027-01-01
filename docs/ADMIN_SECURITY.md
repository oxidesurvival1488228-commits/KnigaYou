# Administrator access policy

The sole administrator account is the Telegram account whose current username is **@SingularityCode**.

## Enforcement
- Admin routes require server-verified Telegram Mini App `initData` HMAC validation; a client-side username check is never trusted.
- The backend checks the verified Telegram username against `ADMIN_TELEGRAM_USERNAME` (defaults to `SingularityCode`).
- Production additionally requires `ADMIN_TELEGRAM_ID`, the immutable numeric Telegram user ID, to prevent username reassignment or impersonation if the username changes hands.
- All admin endpoints fail closed. No client role, query parameter, local storage value or request body can grant privileges.
- The admin UI is a convenience layer only; authorization lives in the API.

## Required production environment
```env
TELEGRAM_BOT_TOKEN=...
ADMIN_TELEGRAM_USERNAME=SingularityCode
ADMIN_TELEGRAM_ID=<numeric Telegram user ID of @SingularityCode>
NODE_ENV=production
```

Never commit bot tokens or numeric account identifiers. The numeric ID must be confirmed from a trusted Telegram update or bot interaction before production activation.

## Current limitations
The dashboard shell and protected read endpoints exist. Database-backed metrics, audit writes and destructive controls remain disabled until their transactional services are implemented. The API intentionally returns `501` for unimplemented mutations rather than pretending an action succeeded.
