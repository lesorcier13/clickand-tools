# Cloudflare Worker — Click&Team Q&A

Preparatory implementation. This project is not deployed and contains no production secrets.

## Required bindings and secrets

- D1 binding DB, created from migrations/0001_initial.sql.
- CORS_ORIGIN: exact browser origin, currently https://lesorcier13.github.io.
- PUBLIC_SITE_URL: https://lesorcier13.github.io/clickand-tools/.
- ADMIN_PASSWORD_HASH: PBKDF2-SHA256 hash generated locally with scripts/create-admin-hash.mjs.
- RATE_LIMIT_SECRET: independent random secret, at least 32 random bytes, hex encoded.
- EMAIL_ENCRYPTION_KEY: 32 random bytes, hex encoded; AES-256-GCM key for optional visitor e-mails.
- TURNSTILE_SECRET: Cloudflare Turnstile server secret.
- BREVO_API_KEY: Brevo transactional API key.
- ADMIN_NOTIFICATION_EMAIL: private inbox receiving new-question notices.
- FROM_EMAIL: verified sender address in Brevo.
- Optional FROM_NAME: defaults to Click&Team.

Do not put secrets in Wrangler vars, repository files, browser JavaScript, or screenshots. Use Wrangler secrets.

## Authentication

The administrator submits the password over HTTPS. The Worker verifies the stored PBKDF2 hash and returns a random eight-hour bearer token. Only a SHA-256 hash of that token is stored in D1. The dashboard must keep the raw token in memory only, not localStorage or sessionStorage, and require a fresh login after a page refresh. Every admin API call uses the Authorization header. CORS is restricted to the exact GitHub Pages origin, and state-changing requests also check Origin.

## Public publishing

The visitor question is public immediately after server-side validation. Turnstile is mandatory and validated with Siteverify; its token is single-use and expires after five minutes. A keyed HMAC fingerprint of the connecting IP is used only for rate limiting; this application does not store the raw IP. The optional e-mail is AES-256-GCM encrypted before storage and only used for reply notifications when explicit consent is supplied.

## Notifications

The Worker writes notification jobs to D1. A five-minute Cron Trigger processes pending jobs and retries failures up to five times. The Worker sends through Brevo's transactional email endpoint. A valid verified sender must be configured first.

## Local development and deployment setup

1. Copy wrangler.example.toml to wrangler.toml.
2. Create a D1 database and replace database_id with the returned identifier.
3. Apply the migration with Wrangler.
4. Set the secrets listed above via Wrangler.
5. Serve or deploy only to a private development endpoint while the front-end uses a configured API URL.

The public front-end origin and Worker API origin are different hosts. This API deliberately uses a narrow CORS allow-list and bearer sessions rather than third-party cookies. Do not enable wildcard CORS.

## Important limits

- No account is created for visitors.
- The API never returns a visitor e-mail, even to the administrator dashboard.
- The dashboard only receives a boolean notification status.
- E-mail retention, account deletion policy, legal wording, and final notification sender must be confirmed before public launch.
- No production API endpoint or secret is committed in this repository.
