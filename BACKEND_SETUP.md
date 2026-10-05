# TrendForgely Backend Setup

The app runs without any of this: projects are saved in the browser and payments
are checked client-side. Follow these steps to switch on **accounts, cloud sync and
server-verified payments**. Everything turns on automatically once the keys exist.

## 1. Supabase project

1. Create a project at https://supabase.com — region **Frankfurt (eu-central-1)** or
   **London (eu-west-2)** for East Africa (there is no Africa region; it can't be changed later).
2. **Settings → API**: copy the Project URL, `anon` key and `service_role` key into `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...   # server only — never commit, never use in browser code
   ```

## 2. Database

Run both migrations, in order (**SQL Editor → New query**, paste, Run — or `supabase db push` with the CLI):

1. `supabase/migrations/000001_init_schema.sql`
2. `supabase/migrations/000002_trendforgely_core.sql`

Then regenerate types so the code matches the live database:
```
npx supabase gen types typescript --project-id <your-project-id> > types/database.ts
```

## 3. Sign-in

**Authentication → URL Configuration**
- Site URL: `http://localhost:3000` (later your real domain)
- Redirect URLs: `http://localhost:3000/auth/callback` and `https://your-domain.com/auth/callback`

**Email (magic link)** works out of the box but Supabase's built-in mailer only sends a few
emails per hour. For real users: **Authentication → SMTP Settings** → use Resend
(https://resend.com, free 3,000/month).

**Google sign-in** (optional): create an OAuth client in Google Cloud Console
(APIs & Services → Credentials → OAuth client ID → Web), add the redirect URI Supabase shows under
**Authentication → Providers → Google**, then paste the client ID and secret there.

## 4. Stripe (test mode)

```
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

The webhook grants export credits and keeps subscriptions in sync.
- **Local testing:** install the Stripe CLI and run
  `stripe listen --forward-to localhost:3000/api/stripe/webhook` — it prints the `whsec_...` secret.
- **Production:** Developers → Webhooks → Add endpoint `https://your-domain.com/api/stripe/webhook`
  with events `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`.

Test card: `4242 4242 4242 4242`, any future date, any CVC.

## How it fits together

| Piece | Where |
|---|---|
| Sign-in page / callback | `app/login`, `app/auth/callback` |
| Session refresh | `middleware.ts` → `lib/supabase/middleware.ts` |
| Signed-in state (user, credits) | `components/auth-provider.tsx` |
| Projects: cloud when signed in, browser otherwise; moves browser projects into the account on first sign-in | `lib/library.ts` |
| Start a payment | `app/api/checkout` |
| Grant credits / sync subscriptions | `app/api/stripe/webhook` |
| Unlock an export (spends a credit in the database) | `app/api/export` → `export_project()` SQL function |
| Newsletter signups | `app/api/newsletter` |

Older files from the first scaffold (`supabase/functions/*`, `lib/services/*`) are no longer used by the app.
