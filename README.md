# Pocket Billing AI by HYNOX — Next.js + TypeScript + Supabase

Single Next.js App Router project ready for standard local development (`npm run dev`) and direct Vercel deployment, backed dynamically by **Supabase (PostgreSQL)**.

## 1. Install dependencies

```bash
npm install
```

## 2. Configure Supabase database

1. Create a Supabase project (or open your existing one).
2. Open **SQL Editor → New query**, paste the full contents of [`supabase/schema.sql`](supabase/schema.sql), and click **Run**.
   - Creates all 8 tables (`platform`, `vendors`, `users`, `sessions`, `enquiries`, `affiliates`, `affiliate_sessions`, `affiliate_payouts`) with **RLS enabled** and default-deny policies (all access goes through Next.js API routes using the server-only service role key).
   - The `platform` pricing schedule (all 13 categories and 14 market price schedules) is auto-seeded on first request.

## 3. Configure environment variables

Copy `.env.example` to `.env.local` (never commit `.env.local`):

```env
NEXT_PUBLIC_STORAGE_MODE=api
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_OR_SECRET_KEY
```

- Find these in **Supabase Dashboard → Project Settings → API** (never prefix `SUPABASE_SERVICE_ROLE_KEY` with `NEXT_PUBLIC_`).
- For **Vercel**, add the exact same 4 environment variables in **Project → Settings → Environment Variables** and redeploy.
- For quick offline/demo mode without a database, set `NEXT_PUBLIC_STORAGE_MODE=local` instead.

## 4. Create your first Super Admin

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (minimum 12 characters) in your terminal and run:

```powershell
$env:ADMIN_EMAIL="admin@yourdomain.com"
$env:ADMIN_PASSWORD="YourStrongPassword123!"
npm run create-admin
```

*(The script reads `.env.local` automatically.)*

## 5. Run locally

```bash
npm run dev
```

Verify Supabase connectivity at **http://localhost:3000/api/health** (look for `"storageMode":"api"`, `"supabaseConfigured":true`, `"databaseConnected":true`).

### Available routes
- `/` — Public landing page & trial signup (`/privacy`, `/terms`, `/trial-terms`)
- `/signup` — Vendor registration
- `/login` → `/app` — Vendor workspace (all 13 business categories)
- `/admin/login` → `/admin` — Super Admin portal
- `/staff/login` → `/staff` — Restaurant waiter & chef portal
- `/affiliate/join`, `/affiliate/login` → `/affiliate/dashboard` — Affiliate partner portal

## Architecture

```text
supabase/
└── schema.sql               # Idempotent PostgreSQL schema + RLS
scripts/
└── create-admin.mjs         # One-time Super Admin bootstrap into Supabase
src/
├── app/
│   ├── (landing)/           # Public landing & legal routes (isolated landing CSS)
│   ├── (portal)/            # Auth, vendor, admin, staff & affiliate routes (isolated portal CSS)
│   └── api/                 # 19 typed Next.js API routes with HttpOnly cookie auth
├── components/              # Landing, auth, portal, admin, affiliate, vendor & shared UI
└── lib/
    ├── api.ts               # Dual-mode API client ("api" for Supabase backend, "local" for browser demo)
    ├── shared/              # Domain models, pricing, market plans & country metadata
    ├── storage/             # Repository interface + localStorage demo adapter
    └── server/
        ├── supabaseAdmin.ts       # Lazy server-only Supabase client
        ├── supabaseRepository.ts  # Full dynamic PostgreSQL repository
        ├── auth.ts                # Salted scrypt hashing + HttpOnly DB sessions
        ├── validation.ts          # Request & workspace integrity validation
        ├── http.ts                # Same-origin CSRF & JSON response helpers
        └── repository.ts          # Repository export
```

## Useful commands
- `npm run dev` — Local development server
- `npm run typecheck` — TypeScript check (`tsc --noEmit`)
- `npm run build` — Production build
- `npm run start` — Production server
- `npm run create-admin` — Bootstrap first Super Admin in Supabase
