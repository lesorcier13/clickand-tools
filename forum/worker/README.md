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

The Worker writes notification jobs to D1. A five-minute Cron Trigger atomically claims each job so concurrent runs do not send the same pending job at once. A processing lock older than 15 minutes is recovered automatically. Failed sends are retried up to five times. This is an at-least-once delivery design: if Brevo accepts a message but the Worker stops before D1 records success, a retry can result in a duplicate email. The Worker sends through Brevo's transactional email endpoint. A valid verified sender must be configured first.

## Data location and observability

Create the D1 database with the EU jurisdiction from the outset. Cloudflare documents that the jurisdiction restricts where the D1 database runs and stores data, and that this setting cannot be added or changed after database creation. It applies to the D1 database itself; it does not, by itself, guarantee that every Worker execution, edge request signal, or Cloudflare service log is processed in the EU.

Use this command when creating the database:

```powershell
npx wrangler d1 create clickteam-forum --jurisdiction eu
```

The example Wrangler configuration explicitly disables persisted Worker Observability logs. Keep application logs free of question text, email addresses, tokens, and IP addresses. The EU jurisdiction applies to the D1 database; it does not guarantee that all Cloudflare edge processing or service metadata is confined to the EU. Turnstile separately processes technical anti-bot signals under Cloudflare's Turnstile privacy terms.

## Local development and deployment setup

1. Copy wrangler.example.toml to wrangler.toml.
2. Create the D1 database with `--jurisdiction eu` as shown above; do not create it first with the default jurisdiction.
3. Replace database_id with the identifier returned by Wrangler.
4. Apply the migration with Wrangler: `npx wrangler d1 migrations apply clickteam-forum --remote`.
5. Generate local random keys with `node scripts/create-secrets.mjs` and generate the admin password hash with `node scripts/create-admin-hash.mjs`.
6. Add each value with `npx wrangler secret put SECRET_NAME`. Do not send secret values in chat or commit them.
7. Configure the Turnstile widget for `lesorcier13.github.io` and use its public site key in `forum/config.js`; store its secret only in Worker secrets.
8. Verify a Brevo sender and set the Brevo API key, admin notification address and sender address as Worker secrets.
9. Deploy only to a private development Worker and set its public origin in `forum/config.js`.

The public front-end origin and Worker API origin are different hosts. This API deliberately uses a narrow CORS allow-list and bearer sessions rather than third-party cookies. Do not enable wildcard CORS.

## Important limits

- No account is created for visitors.
- The API never returns a visitor e-mail, even to the administrator dashboard.
- The dashboard only receives a boolean notification status.
- E-mail retention, account deletion policy, legal wording, and final notification sender must be confirmed before public launch.
- No production API endpoint or secret is committed in this repository.
