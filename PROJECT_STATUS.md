# TrendForgely Project Status

Last updated: 2026-11-21

This document records the current application setup and the external services configured during development.

## Product overview

TrendForgely is an AI-powered content creation platform. The main user journey is:

```text
Discover trends → Research a niche → Create content in Studio → Save projects → Export files
```

## Current application routes

### Public routes

- `/` — landing page
- `/about` — product information
- `/login` — email magic-link login and Google sign-in
- `/signup` — email magic-link signup and Google signup
- `/terms` — terms of service
- `/privacy` — privacy policy
- `/auth/callback` — Supabase Auth callback

### Authenticated application routes

- `/dashboard` — trend radar and regional trends
- `/niche` — niche research and video analysis
- `/studio` — content creation workspace
- `/library` — saved projects
- `/community` — community content/formats
- `/checkout` — plans, payment, and exports
- `/settings` — account profile, plan, credits, and sign out

The authenticated routes are wrapped by `app/(app)/layout.tsx` and rendered inside `components/app-shell.tsx`.

## Authentication

Authentication is handled by Supabase Auth.

### Google OAuth flow

```text
User clicks Google sign-in
        ↓
Supabase redirects to Google
        ↓
Google redirects to Supabase:
/auth/v1/callback
        ↓
Supabase redirects to the app:
/auth/callback
        ↓
The app exchanges the code for a session
        ↓
The user reaches the dashboard
```

Relevant files:

- `app/login/page.tsx`
- `app/signup/page.tsx`
- `app/auth/callback/route.ts`
- `components/auth-provider.tsx`
- `lib/supabase/client.ts`
- `lib/supabase/middleware.ts`

Google Cloud OAuth configuration:

- Application type: Web application
- Local JavaScript origin: `http://localhost:3000`
- Production JavaScript origin: `https://YOUR_PRODUCTION_DOMAIN`
- Supabase callback URI: `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`

Supabase URL configuration:

- Site URL: `https://YOUR_PRODUCTION_DOMAIN`
- Local redirect URL: `http://localhost:3000/auth/callback`
- Production redirect URL: `https://YOUR_PRODUCTION_DOMAIN/auth/callback`

### Email magic-link flow

The app uses `supabase.auth.signInWithOtp()` for passwordless email login/signup. Supabase Auth generates the one-time link, while Brevo is configured as the SMTP delivery provider.

The Magic Link email template is customized in Supabase under:

`Authentication → Email Templates → Magic Link`

The template must preserve this variable:

```text
{{ .ConfirmationURL }}
```

## Route protection

Unauthenticated users cannot access the application routes. Protection exists in two places:

1. `lib/supabase/middleware.ts` redirects unauthenticated requests before the page loads.
2. `components/app-shell.tsx` checks the client session and displays an account-loading state while the session is resolved.

Protected routes include:

```text
/dashboard
/niche
/studio
/library
/community
/checkout
/settings
```

## User plans and credits

New accounts default to the `free` plan.

The database profile uses:

- `free`
- `pro`
- `studio`

The account status is loaded by `components/auth-provider.tsx` from the `users.subscription_tier` column.

The settings page displays:

- User name
- User email
- Avatar, when provided by Google
- Current plan
- Export credits
- Upgrade link for Free users
- Sign-out action

Relevant files:

- `components/auth-provider.tsx`
- `components/app-shell.tsx`
- `app/(app)/settings/page.tsx`
- `lib/plans.ts`

## Database

Database migrations are stored in:

```text
supabase/migrations/000001_init_schema.sql
supabase/migrations/000002_trendforgely_core.sql
```

Run them in this order against the production Supabase project:

1. `000001_init_schema.sql`
2. `000002_trendforgely_core.sql`

The migrations create and configure:

- `users`
- `content`
- `tags`
- `content_tags`
- `trending_topics`
- `subscriptions`
- `projects`
- `project_texts`
- `assets`
- `purchases`
- `credits`
- `usage_events`
- `newsletter_subscribers`
- Storage buckets and storage policies
- RLS policies
- The automatic profile trigger for new Auth users
- The `export_project()` database function

The user profile trigger creates a `public.users` row after a new `auth.users` record is created. New profiles default to the Free plan.

## Supabase environment variables

The application reads these variables:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_OR_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SECRET_OR_SERVICE_ROLE_KEY
```

The publishable/anon key is allowed in browser code. The secret/service-role key is server-only and must never use a `NEXT_PUBLIC_` prefix.

The production values must be configured in Vercel Project Settings → Environment Variables. Local values belong in `.env.local`.

Do not commit `.env.local` or any downloaded OAuth credentials file.

## Brevo SMTP

Brevo is used to deliver Supabase Auth email messages.

Supabase SMTP settings:

```text
SMTP host: smtp-relay.brevo.com
SMTP port: 587
SMTP username: Brevo SMTP login
SMTP password: Brevo SMTP key
Sender name: TrendForgely
Sender email: verified Brevo sender
```

Use a Brevo SMTP key, not a Brevo API key. The SMTP key belongs in Supabase’s SMTP settings and not in the application repository.

## Payments and paid plans

Stripe checkout is handled by:

- `app/api/checkout/route.ts`
- `app/api/stripe/webhook/route.ts`
- `app/(app)/checkout/page.tsx`

The webhook records purchases, grants credits, updates subscriptions, and updates the user plan. Export access is enforced server-side through `app/api/export/route.ts` and the `export_project()` database function.

Required production payment variables include:

```env
STRIPE_SECRET_KEY=...
STRIPE_WEBHOOK_SECRET=...
```

## External integrations

The project also supports:

- OpenRouter for text generation
- Hugging Face or Pollinations for image generation
- YouTube Data API for popular videos
- Google Trends and Google News sources for trend data
- Stripe for checkout and paid exports

These services require their own environment variables from `.env.example`.

## Important implementation notes

- `SYSTEM_DESIGN.md` contains the original planned architecture and is not always identical to the current implementation.
- `BACKEND_SETUP.md` contains the backend setup notes and migration order.
- The Supabase CLI is not currently installed locally; migrations can be run through the Supabase SQL Editor or through the CLI after installation and project linking.
- Google OAuth and email magic-link authentication are separate flows. Google sign-in does not use the Magic Link email template.
- `components/app-shell.tsx` keeps all React hooks before its authentication gate so the hook order remains stable after login redirects.

## Recommended next verification checklist

- [ ] Confirm both database migrations exist in the production Supabase project.
- [ ] Confirm the `on_auth_user_created` trigger exists.
- [ ] Test Google signup on localhost.
- [ ] Test Google signup on the production domain.
- [ ] Test email magic-link delivery through Brevo.
- [ ] Confirm the new user appears as Free in `/settings`.
- [ ] Test a paid checkout in Stripe test mode.
- [ ] Confirm the webhook changes credits and plan status.
- [ ] Rotate any credentials that were previously exposed during setup.

## Admin Dashboard & Management (#5 — Completed)

The Admin Console (`/admin`) and Management API (`/api/admin/users`) support role-based administration:

- **Super Administrators (`super_admin`):**
  - Change account roles (`user`, `admin`, `super_admin`) with self-demotion protection.
  - Change user subscription tiers (`free`, `pro`, `studio`).
  - Grant or deduct export credits (`-1`, `+1`, `+5`).
  - View live application audit logs (`audit_logs`), including detailed diffs for `admin.user_updated` events.
- **Administrators (`admin`):**
  - Search/filter user accounts.
  - Manage user subscription tiers (`free`, `pro`, `studio`) and export credits.
- Relevant files:
  - `app/(app)/admin/page.tsx`
  - `app/(app)/admin/users-table.tsx`
  - `app/api/admin/users/route.ts`
  - `lib/supabase/authorization.ts`

## Remaining Roadmap & Functional Gaps (To Be Tackled Later)

### 1. Video Generation & Persistence
- [ ] **Audio / Voiceover / Background Music:** `lib/video/makeVideo.ts` currently records a silent HTML5 `<canvas>` stream (`canvas.captureStream(30)`). Add TTS voiceover generation (e.g., ElevenLabs / OpenAI Audio) and/or background music mixed via Web Audio API `AudioContext`.
- [ ] **True AI Video Generation Model:** Optionally integrate a text-to-video / image-to-video model (e.g., via fal.ai, Replicate, Runway, or Luma) alongside the browser Ken Burns slideshow renderer.
- [ ] **Cloud & IndexedDB Video Persistence:**
  - `lib/project.ts` keeps `videoBlob` in memory only and strips `video: undefined` on save.
  - `lib/library.ts` (`cloud.put()` and `toSaved()`) currently ignores `kind === "video"` assets. Update `library.ts` to upload rendered video blobs to the private `assets` Supabase Storage bucket and restore signed URLs when opening a saved project.
- [ ] **Background Tab Rendering Resilience:** `makeVideo.ts` uses `requestAnimationFrame` in real time, which browsers throttle when the tab is backgrounded. Switch to an offline/WebCodecs or worker-driven frame clock so rendering doesn't stutter when switching tabs.

### 2. Paywall, Checkout & Export Security
- [ ] **Server-Side Watermarking / Paywall Enforcement:**
  - `app/api/generate/image/route.ts` currently returns full-resolution, unwatermarked base64 images to the browser, and watermarks in Studio (`app/(app)/studio/page.tsx`) and Checkout (`app/(app)/checkout/page.tsx`) are CSS text overlays. Burn watermarks server-side on preview images or serve clean originals only after `export_project()` verification.
  - Restrict or gate raw copy-to-clipboard in Studio for unexported projects if strict paywalling is desired.
- [ ] **Pro & Studio Subscriber Instant Unlock on Checkout:**
  - In `app/(app)/checkout/page.tsx`, the "Unlock without paying" flow only checks `(credits ?? 0) > 0`. Update it to also check `plan === "pro" || plan === "studio"` (since `export_project()` RPC already grants free unlimited exports to active subscribers) so Pro/Studio users can unlock with one click instead of seeing the Stripe payment form.
- [ ] **Cloud Fallback on Checkout Reload:**
  - `saveProject()` in `lib/project.ts` strips base64 images when `sessionStorage` exceeds its ~5MB quota. Update `app/(app)/checkout/page.tsx` to fall back to `getSaved(project.id)` from Supabase/IndexedDB when returning from a Stripe redirect so images are never missing.

### 3. Advertised Plan Features & Account Settings
- [ ] **Stripe Customer Billing Portal:** Add `/api/billing/portal` and a "Manage subscription" button in `app/(app)/settings/page.tsx` so Pro and Studio subscribers can cancel, upgrade, or update payment methods.
- [ ] **Editable User Profile:** Allow users to update their `full_name`, `avatar_url`, and default `region` in `/settings`.
- [ ] **Pro Plan — Brand Kit & Saved Tones:** Add database storage and Studio UI for custom brand colors, watermarks/logos, and custom saved tones (promised in `lib/plans.ts`).
- [ ] **Studio Plan — Team Seats & API Access:** Add team/workspace membership tables, invite flows, and API key management for the `$49/mo` Studio tier.

### 4. AI Provider Reliability, Persistent Rate Limiting & Codebase Cleanup
- [ ] **Pin Production AI Models:** Replace the default `openrouter/free` random model router (`lib/ai/text.ts`) and keyless Pollinations fallback (`lib/ai/image.ts`) with pinned, reliable production models and task-specific routing.
- [ ] **Persistent Rate Limiting & Trend Caching:**
  - `lib/rate-limit.ts` and `lib/trends/fetch.ts` currently use in-memory `Map` objects that reset on serverless cold starts. Wire them to the existing `usage_events` and `trending_topics` Supabase tables (or Upstash Redis).
- [ ] **Dynamic Community Formats:** `app/(app)/community/page.tsx` currently renders 10 hardcoded templates. Connect it to the database so users can publish, browse, and upvote community formats.
- [ ] **Clean Up Unused Edge Function & Service Stubs:** Remove or consolidate the unused stub functions in `supabase/functions/*` (`ai-content-generate`, `content-export`, `stripe-webhook`, `trending-scraper`) and unused helpers in `lib/services/*`.
