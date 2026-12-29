# Self-hosting guide
## Local development
`npm run setup` installs each React application's pinned dependencies from its own package-lock.json. `npm run build` bundles both frontends. `npm start` serves both plus the API from one origin. Edit source, rebuild, restart. There are no cloud service credentials in this repository.

## Single-server deployment
Use Node 22.13+ or Node 24. A Linux machine, durable disk and HTTPS reverse proxy are required. The app's two React bundles are mounted under `/landing-assets/` and `/portal-assets/`; route `/` to landing, `/login` and `/signup` to auth, `/app` to vendor portal, `/admin/login` and `/admin` to admin. All APIs are same-origin under `/api/`. Do not expose the source tree, database or port directly to the public Internet.

For Docker:
```bash
docker build -t pocket-billing-ai .
docker volume create pocket-billing-data
docker run -d --name pocket-billing --restart unless-stopped \
  -p 127.0.0.1:3000:3000 \
  -v pocket-billing-data:/data \
  -e APP_ORIGIN=https://YOUR-DOMAIN.example \
  pocket-billing-ai
```
Replace the illustrative domain with the real HTTPS origin, terminate TLS at the reverse proxy, forward requests to localhost:3000, and keep the database volume private and writable by the container user. Production mode requires HTTPS APP_ORIGIN and Secure session cookies. Configure proxy headers, trusted client-IP handling and abuse controls for the actual topology; the included in-process rate limiter uses the direct socket address, so an unconfigured proxy can cause shared limits.

Bootstrap one admin with `ADMIN_EMAIL` and `ADMIN_PASSWORD` (12+ chars) passed securely in the environment to `npm run create-admin` on the same database. In Docker, use your secret manager or temporary environment variables with `docker exec`; do not put real passwords in Git, the Dockerfile, logs or shell scripts. No public admin registration endpoint. Vendors self-register or admin creates an account with a temporary password that must be changed at first sign-in. Phone login is password based; mobile ownership is not verified yet.

## Launch checklist (not completed automatically)
1. Decide actual hosting/domain and persistent database backup/restore. SQLite WAL is single-server, not a shared cluster database. Plan Postgres or equivalent and transactional migrations before multi-instance scale. Back up using SQLite's supported backup mechanism, not file copy while writes are active.
2. Security review: independently test auth, authorizations, CSRF, session expiry, concurrency, invoice integrity, upload limits, retention/deletion and data access/export. Add verified mobile OTP/account recovery, MFA for admin, security monitoring and distributed abuse controls before public launch. The current app uses salted scrypt, HttpOnly/Secure-in-production sessions, same-origin JSON API and server-enforced vendor and admin roles. It is not a security certification. Use real consent/legitimate purpose and access controls for admin cross-shop customer data.
3. Finalize privacy policy, terms, trial/subscription conditions, tax-invoice compliance, business support/contact and data retention with appropriate advisors. Landing legal text requires review. Configure accurate per-category price/trial before opening signup; no processor charges automatically.
4. Confirm device capabilities on actual Android and iOS: microphone permissions/languages, uploaded receiving QR, PDF file sharing, WhatsApp contact and attachment handoff, touch layout, password manager, offline/error handling. The web app requires a server connection; no private data is cached for offline use. See mobile/README.md.
5. Integrate PhonePe for HYNOX's vendor subscription fees if wanted. Keep that separate from customer-to-vendor UPI; V1 displays vendor-uploaded receiving QR and manually records verified receipt. Do not show a claim of gateway/automatic receipt before integrating and testing a real authorized merchant.
