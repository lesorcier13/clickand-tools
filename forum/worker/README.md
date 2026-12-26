# Cloudflare Worker — Click&Team Q&A

## Current deployment state

The isolated preview environment is deployed and has been functionally tested. The production Worker and D1 remain separate and must not be changed without explicit approval.

| Resource | Preview | Production |
|---|---|---|
| Worker | clickteam-forum-api-preview | clickteam-forum-api |
| D1 database | clickteam-forum-preview | clickteam-forum |
| Wrangler file | wrangler.preview.toml | wrangler.toml |
| Pages origin | https://clickteam-preview.pages.dev | https://lesorcier13.github.io |

## Preview bindings and configuration

- D1 binding DB points to clickteam-forum-preview.
- CORS_ORIGIN is the exact Preview Pages origin.
- PUBLIC_SITE_URL points to the Preview Pages site.
- FROM_NAME, FROM_EMAIL and ADMIN_NOTIFICATION_EMAIL are runtime variables.
- Cron Trigger runs every five minutes.
- Persisted Worker Observability logs are disabled.
- EMAIL_ENCRYPTION_KEY_VERSION is currently 1.

The Preview Worker secrets are stored in Cloudflare, not in this repository:
- ADMIN_PASSWORD_HASH
- RATE_LIMIT_SECRET
- EMAIL_ENCRYPTION_KEY (version 1)
- EMAIL_ENCRYPTION_KEY_V2 (only when rotating to version 2)
- TURNSTILE_SECRET
- BREVO_API_KEY

The administrator notification inbox is currently a normal runtime variable in Preview. Move it to a Worker secret before production and remove the private value from tracked configuration.

## Safe local commands

Run commands from forum/worker. The default npm scripts explicitly use wrangler.preview.toml:

- npm run check — syntax checks for Worker and front-end JavaScript.
- npm run dev — local Wrangler development against Preview configuration.
- npm run d1:apply — migration command targeting Preview D1.
- npm run deploy — deploys only the Preview Worker.

Do not remove the --config wrangler.preview.toml option from the default scripts. Do not run wrangler.toml against production during development.

## Security model

- Public questions are validated server-side, including Turnstile Siteverify, hostname/action, honeypot, length limits and per-IP rate limiting using a keyed HMAC fingerprint.
- The raw client IP is not stored by this application in D1.
- Visitor email addresses are optional, require a separate explicit notification consent and are encrypted with AES-GCM before being stored in private_contacts.
- Public API responses and the admin dashboard never return the visitor's email address; the dashboard receives only a notification-enabled boolean.
- Public question and reply content is rendered as text, not HTML.
- Admin routes require a short-lived Bearer session. The raw token is held in browser memory only; D1 stores its SHA-256 hash.
- CORS is restricted to the exact allowed origin, and mutation routes check Origin.
- The Worker currently uses PBKDF2-HMAC-SHA256 with 100,000 iterations. This is below OWASP's current 600,000-iteration PBKDF2-HMAC-SHA256 recommendation. Do not raise it without measuring CPU time in the actual Workers plan. Cloudflare documents native node:crypto support at the current compatibility date but no native Argon2 support; the Free plan has a 10 ms CPU limit per request and 128 MB per isolate. Evaluate Cloudflare Access with MFA and/or a measured compatible KDF before production.

## Notification processing

Notification jobs are written to D1. A five-minute Cron atomically claims jobs. Failed delivery is retried up to five times; stale processing jobs can be recovered after 15 minutes. This is an at-least-once design: a duplicate can occur if Brevo accepts a message but the Worker fails before marking the D1 job as sent.

Both directions have been manually tested on Preview:
1. new public question → administrator notification;
2. administrator reply → visitor notification after explicit consent.

The visitor-email decryption query was corrected to return the exact email_ciphertext, email_iv and encryption_key_version fields expected by the decryptor.

Email key rotation is now versioned: v1 uses EMAIL_ENCRYPTION_KEY; v2 uses EMAIL_ENCRYPTION_KEY_V2. The five-minute Cron re-encrypts up to ten older contacts per run once EMAIL_ENCRYPTION_KEY_VERSION is set to 2. Keep the v1 secret until D1 confirms that no version-1 contacts remain. See KEY-ROTATION.md. The Preview environment currently remains on version 1.

## Remaining production requirements

- Finalize legal notices and privacy information, including controller identity, purposes, legal bases, recipients, retention and deletion process.
- Move the administrator notification email to a Worker secret.
- Authenticate the sending domain with SPF/DKIM/DMARC; do not assume Gmail free-mail sender warnings are resolved.
- Strengthen and benchmark admin password hashing.
- Add automated integration/security tests and verify retry/duplicate scenarios.
- Perform real mobile and accessibility checks.
- Review every production-bound file change individually. Do not merge the entire preview branch into main without a file-by-file audit.
