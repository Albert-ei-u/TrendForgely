# TrendForgely Collaboration Guide

This remains one Next.js application. We separate ownership and Git workflow without moving files or changing runtime behavior.

## Frontend ownership

Frontend work normally belongs in `app/page.tsx`, public pages, `app/(app)/dashboard`, `niche`, `studio`, `library`, `community`, and `settings`, plus `components/landing`, `components/ui`, `components/logo.tsx`, `components/icons.tsx`, `app/globals.css`, and `public`.

Frontend code consumes backend data through API routes. It must not access service-role keys, Stripe secrets, SMTP credentials, or Supabase administrative APIs.

## Backend ownership

Backend work normally belongs in `app/api`, `app/auth`, `lib/trends`, `lib/ai`, `lib/supabase`, `lib/stripe.ts`, `lib/rate-limit.ts`, `lib/library.ts`, `lib/project.ts`, `supabase`, `middleware.ts`, and `types/database.ts`.

This includes authentication, authorization, input validation, rate limiting, database queries, RLS, external APIs, Stripe webhooks, storage, and server-only secrets.

## Shared files

Coordinate before changing `components/auth-provider.tsx`, `components/app-shell.tsx`, `app/layout.tsx`, `app/(app)/layout.tsx`, `lib/plans.ts`, `lib/utils.ts`, `types`, `package.json`, `next.config.js`, `.env.example`, or `PROJECT_STATUS.md`.

The auth provider, app shell, middleware, and Supabase helpers are security-sensitive. Frontend visual changes in those files require backend-owner review.

## Frontend/backend contract

Frontend code calls routes such as `GET /api/trends`, `GET /api/niche`, `POST /api/generate/text`, `POST /api/generate/image`, `POST /api/generate/insights`, `POST /api/checkout`, and `POST /api/export`.

Frontend code should not assume database tables or call Supabase directly for server-owned operations. New data requirements should first receive an API response contract. If a response changes, coordinate frontend and backend changes so neither side is merged in a broken state.

## Git workflow

Do not work directly on `main`. Use focused branches named `frontend/<description>`, `backend/<description>`, or `security/<description>`.

Each contributor should pull the latest `main`, create one focused branch, change only the owned area unless coordinated, run checks, and open a pull request into `main`.

Before new work, use `git fetch origin` followed by `git rebase origin/main`. Do not force-push over another person’s branch.

Run `git diff --check`, TypeScript validation, and the production build before merging.

## Security rules

- Never commit `.env.local`, `.env`, OAuth JSON files, SMTP keys, API keys, or secret/service-role keys.
- Never send secrets through GitHub, chat, pull requests, or screenshots.
- `NEXT_PUBLIC_*` values are public and must never contain secrets.
- Publishable Supabase keys may be used in browser code; secret/service-role keys are server-only.
- Google Client Secrets belong in Supabase provider settings.
- Brevo SMTP credentials belong in Supabase SMTP settings.
- Private API routes must keep server-side authentication checks.
- Do not weaken RLS, remove rate limits, bypass webhook verification, or trust client-provided user IDs.
- If a secret is exposed, revoke it first, then clean the history and replace it.

## Environment setup

Use `.env.example` as the safe template. Each collaborator creates an ignored `.env.local`. Frontend-only work should use non-secret configuration and a working backend URL; it must not require production secrets. Production values belong in Vercel and Supabase settings, not Git.

## Principle

`Frontend UI → Next.js API route → external service or Supabase → safe response → Frontend UI`

Ownership is separated through branches, reviews, and file boundaries—not by duplicating or physically splitting the application.
