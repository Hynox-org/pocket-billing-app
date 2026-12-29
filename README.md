# Pocket Billing AI by HYNOX — Unified source repository
One repository, three user-facing areas: public landing and trial signup, the authenticated vendor workspace, and a separate Super Admin portal. The approved responsive emerald UI and twelve-step category-aware tour are retained. This package is the self-hostable React + Node.js/SQLite V1 foundation, not a deployed public production service. No live preview credentials or customer data are included.

## Quick start (developer)
Requirements: Node.js **22.13+** (Node 24 recommended), npm, and a writable persistent data directory.

The supplied ZIP includes tested prebuilt frontends: after extracting, `npm start` launches immediately without installing frontend dependencies. To edit source and rebuild, use:

```bash
npm run setup
npm run build
npm start
```

Open **http://127.0.0.1:3000/**. The server creates an empty SQLite database at `data/pocket-billing.sqlite`. The landing's trial form creates a real account (mobile and password) and redirects to `/app?tour=1`. New businesses start empty; select one of 13 categories. Existing users sign in at `/login`. No default users, passwords or products.

### Create your first Super Admin
Set the following two environment variables securely for this command (do not commit secrets):
`ADMIN_EMAIL` and `ADMIN_PASSWORD` (minimum 12 characters).
Then run:
```bash
npm run create-admin
```
Open **http://127.0.0.1:3000/admin/login**. Admin can configure category prices and free trial days, enable new registrations, create vendors with owner phone/temporary password, review subscriptions, customer records and support. A manually created vendor must change the temporary password at first login. Trial duration and price come from the server; a new trial is snapshotted at registration. Existing trial end and already-created subscription records are preserved.

### Change files without confusion
| Area | Main source |
| --- | --- |
| Public landing and signup | `apps/landing/src/App.jsx` |
| Vendor navigation | `apps/portal/src/vendor/VendorPortal.jsx` |
| Catalog/wholesale inventory | `apps/portal/src/vendor/inventory.jsx` |
| POS checkout and bulk quantities | `apps/portal/src/vendor/checkout.jsx` |
| Game sessions & group combined billing | `apps/portal/src/vendor/gaming.jsx` |
| Customers, orders, invoices and reporting | `apps/portal/src/vendor/records.jsx` |
| Rewards & credits | `apps/portal/src/vendor/rewards.jsx` |
| QR image and invoice/PDF sharing | `apps/portal/src/vendor/receipt.jsx` |
| Settings, support and GST defaults | `apps/portal/src/vendor/settings.jsx` |
| Voice and guided tour | `apps/portal/src/vendor/voice.jsx`, `apps/portal/src/vendor/tour.jsx` |
| Admin portal | `apps/portal/src/admin/AdminPortal.jsx` |
| Shared category/UI/billing rules | `apps/portal/src/shared/` |
| Authentication UI and API client | `apps/portal/src/auth/` |
| Server routes & persistence | `server/index.mjs`, `server/db.mjs`, `server/auth.mjs`, `server/validation.mjs` |
| Mobile wrapper instructions | `mobile/` |

See [Architecture](docs/ARCHITECTURE.md) and [Deployment](docs/DEPLOYMENT.md).

## Supported V1 workflows
- 13 category-specific workspaces with appropriate inventory, order defaults and guided tour; category-aware wholesale bulk quantity and game timer/session controls.
- GST rate, enabled/exempt, inclusive/exclusive, discounts, customer and order history, invoices, PDF, reports, CSV audit worksheets.
- Gaming: one combined group bill and one payment, player customer identities preserved, same pending bill finalized manually.
- Vendor-configured loyalty rewards and credits; private support ticket history and admin replies.
- Reusable QR image per vendor; cashier checks actual receipt then records payment. WhatsApp uses system file sharing or PDF download/manual attach. No automatic payment verification or message delivery.
- Browser voice input/output, language, voice style, speed and deterministic supported billing commands. Independent trained HYNOX Voice AI is **not** included.

## Verify locally

```bash
npm test
npm run test:browser
```

Browser tests use a disposable SQLite database and test-only accounts. On a Mac or other platform where the bundled Linux Chromium cannot launch, set `BROWSER_EXECUTABLE_PATH` to the installed Chrome/Chromium binary. No actual payments, WhatsApp sends, or external accounts are used. See [QA report](docs/QA_REPORT.md).

## Before exposing publicly
This is a functional self-hosted foundation, with authenticated tenant separation and server persistence verified locally. It has not undergone independent production security or load review. Use HTTPS, backups, real ownership verification and recovery flows, and review legal/privacy/terms/GST requirements before opening registration to the public. Complete the checklist in [Deployment](docs/DEPLOYMENT.md); multiple instances need a shared transactional database and distributed rate limiting. Native Android/iOS packaging and device-level voice/WhatsApp tests still need native tools/signing. PhonePe platform subscriptions, live dynamic merchant QR, and payment verification remain deferred as requested.

## V16 update
Restaurant: Tables and Restaurant Operations, Staff Accounts, Kitchen Orders. Owner creates role-scoped waiter/chef logins from the dashboard; staff sign in at /staff/login and must change temporary passwords. Chef tickets are shared database records. Waiter records payment only after confirmation, or leaves the same pending bill for the counter. Existing customers/billing/administration remain separate. New category dashboards expose Stock & Purchases, Food Operations, Appointments & Staff / Jobs & Services, Bookings & Passes, and Business Operations. Some records are references/planning (e.g., tier pricing, serial allocation, rate cards, deposits, returns); they do not pretend to be automatic adjustments to tax, bank or stock ledgers. See docs/QA_REPORT.md and mobile/README.md. Run npm run test:operations and npm run test:restaurant-ui after dependencies are installed to reproduce additional tests.

## V19 international and affiliate update
All vendor menus are category-specific; there is no universal Business Operations tab. Vendor Reports displays sales/invoices/tax/received/pending, with optional expense logging and today's/monthly expense totals. Profit/loss is deliberately not exposed.

Phone login accepts international country codes using embedded Google libphonenumber / Unicode CLDR metadata; local India accounts are compatible. No OTP/phone ownership verification is included. Vendor business country is captured on enrollment and cannot silently change. India's category trial can be edited by Super Admin; outside India the initial trial is always 15 days. Super Admin sets per-country subscription prices or explicit regional Europe/GCC/Arab prices, with country override priority. Currency-specific minor units are stored without FX conversion; mixed-currency subscription amounts are not summed as INR. Historic issued fee currency/amount remains unchanged. Vendor operational POS sales/tax currently remain INR/India-oriented; localization, payments, app signing and physical POS tests are separate production work.

Affiliate enrollment is available from landing footer /affiliate/join. Affiliates have independent email/password sessions, unique referral codes and links; new vendor registrations via referral are attributed once. Commission = 15% of confirmed Received platform subscription fees within first six fee-issue calendar months, never customer invoice amounts; unpaid/trial fees create no commission. Super Admin Affiliates shows referral enrollments, fee/commission totals by currency and a manual already-paid payout recording workflow. No money movement is performed. Test commands: npm run test:international, npm run test:affiliate, npm run test:global-ui, npm run test:affiliate-ui. The private Sites portfolio/affiliate previews are sample interface previews only; deploy this authenticated application for real accounts.

## V20 approved subscription pricing

India and 13 international market schedules are initialized on first startup of V20. India keeps existing configured trial lengths; non-India trials remain 15 days. All subscription fees are tax-exclusive; Indian GST estimate is 18% (verify classification with CA), other markets display applicable local taxes, not a fabricated fixed tax. Restaurant active waiter and chef logins are counted by the server; the rate is market-specific, added to the base monthly subscription when a new fee is prepared. Existing issued monthly fee records and existing trial expirations are preserved; no automatic payment or renewal charges are made. Affiliate commission remains on received pre-tax fee. Country-specific operational tax invoicing, tax calculation/collection on actual platform subscriptions, currency localization, payments and invoice compliance, native and POS device testing remain production prerequisites.

Run explicit V20 tests: `node --test tests/approved-pricing.test.mjs`.
