## Inventory IMS

Multi-tenant inventory management system built with Next.js 14 App Router, Supabase (Auth, Postgres, Storage, Realtime), Tailwind, and CHIP-In payments for report subscriptions.

### Tech Stack

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS + light UI primitives (buttons, cards, tables)
- Supabase JS client and service role helpers
- Supabase Postgres schema & migrations under `supabase/migrations`
- CHIP-In payment integration via `/api/payments/chipin/*`
- QR scanning with `@yudiel/react-qr-scanner`

### Local Setup

1. Install dependencies

```bash
npm install
```

2. Copy `env.example` to `.env.local` and populate the required values (Supabase project URL/keys, CHIP-In keys, `SUPER_ADMIN_EMAILS`, etc.).

3. Start the dev server

```bash
npm run dev
```

4. (Optional) spin up Supabase locally

```bash
npm run supabase:start
# apply migrations
npm run db:migrate
```

### Project Structure Highlights

- `src/app/(auth)` → login/register flows
- `src/app/(tenant)` → dashboard, receiving, storage, dispatch, reporting
- `src/app/(super-admin)` → super admin tenant management console
- `src/app/api` → REST endpoints for auth, inventory, alerts, reports, payments
- `supabase/migrations` → Postgres schema, RLS, helper functions (e.g., FIFO stock adjustments)

### Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start Next.js dev server |
| `npm run build` / `npm run start` | Production build & serve |
| `npm run lint` | ESLint |
| `npm run supabase:start` / `npm run supabase:stop` | Manage local Supabase stack |
| `npm run db:migrate` | Push SQL migrations to Supabase |

### Next Steps

- Wire CHIP-In credentials/URLs and test the webhook endpoint.
- Enable scheduled low-stock/expiry checks via Supabase cron or Next.js background tasks.
- Harden auth flows (password reset, email templates) and add e2e tests.
- Configure Supabase Auth email (SMTP) so password reset emails are delivered automatically.
- **Configure Supabase Redirect URL**: In Supabase Dashboard → Authentication → URL Configuration, add your reset password URL to "Redirect URLs":
  - For local dev: `http://localhost:3000/reset-password`
  - For production: `https://your-domain.com/reset-password`
  Without this, reset links won't include the required authentication tokens.

