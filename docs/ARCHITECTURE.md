# Source map
- `apps/landing/src/App.jsx`: approved public landing page, business categories, trial form, sign-in links. The form obtains category price/trial days from `GET /api/categories`.
- `apps/portal/src/vendor/VendorPortal.jsx`: vendor navigation and state orchestration. Each functional module has its own file: `checkout.jsx`, `inventory.jsx`, `gaming.jsx`, `records.jsx`, `rewards.jsx`, `receipt.jsx`, `settings.jsx`, `voice.jsx`, `dashboard.jsx`, `tour.jsx`.
- `apps/portal/src/admin/AdminPortal.jsx`: admin management, customer views, category pricing/trials, subscriptions, tickets and enquiries. Admin inspection of vendor screens is read-only.
- `apps/portal/src/shared/model.js`: calculation, stock, session, reward and aggregate logic. `config.js` contains category labels and options; `ui.jsx` contains shared presentation.
- `apps/portal/src/auth/AuthPage.jsx`: signin/signup/password screens. `api.js` is the portal API client.
- `apps/portal/src/main.jsx`: role-scoped data loading, serialized revisioned persistence and routing.
- `server/index.mjs`: HTTP routes, auth/authorization and static serving. `db.mjs`: SQLite schema, vendor/plan persistence. `auth.mjs`: salted scrypt password hashes and HttpOnly sessions. `validation.mjs`: request validation and immutable paid bill check. `create-admin.mjs`: initial owner admin bootstrap.
- `mobile/`: mobile packaging configuration template and device validation guide.

## Restaurant roles and category-specific operations

The restaurant owner creates restricted waiter and chef accounts. Staff IDs are generated separately from vendor mobile logins. A generated temporary password is displayed once, stored as salted scrypt hash, and must be changed at first sign-in. Waiters access only table orders and explicit manual payment recording; chefs access only kitchen ticket status updates. Staff actions are scoped to the user's restaurant ID and share the same revisioned database records. Owner views refresh about every two seconds when no local changes are pending. Conflicts cause a reload rather than stale overwrite. Staff attribution is kept on table items, invoices, kitchen tickets, and audit entries. Disabling a staff account revokes its sessions.

Category-specific operational data is isolated under allowed categoryFeatures namespaces and serialized to the authenticated vendor's data record. Operational records and quotations must not be interpreted as bank-confirmed receipts or automatic accounting/tax filings.

## Platform deployment boundary

Online-first. Android/iOS app packaging and POS browser terminals use the same backend API; no customer data offline queue is introduced. The existing PDF receipt is primary, using system file sharing where supported and a manual attach fallback. Printing is optional through a connected OS printer; direct USB/Bluetooth thermal integration requires device-specific SDK/permissions and physical testing. Mobile app signing, device compatibility and payment/WhatsApp integrations remain production work, not claimed working on hardware.
