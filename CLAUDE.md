@AGENTS.md

# PromptToInvoice

AI invoice generator for freelancers and small businesses (US/EU market). Users describe their work in plain language, and the app turns it into an invoice they can edit, save and print.

## Stack

- **Next.js 16** (App Router, Turbopack), **React 19**, **TypeScript 6** (strict, `noUncheckedIndexedAccess`). The backend runs as Next.js route handlers in `app/api/`; there is no separate server.
- **PostgreSQL + Prisma 7**: uses `@prisma/adapter-pg`. The client is generated into `lib/generated/prisma` (git-ignored, never edit it). Config is in `prisma.config.mjs`, which loads `.env.local`.
- **Clerk** (`@clerk/nextjs` 7): `proxy.ts` protects `/app(.*)`. Sign-in and sign-up pages are at `/login` and `/signup`.
- **Stripe** (`stripe` 23.4.0, pinned API version): hosted Checkout + Customer Portal for the Professional plan. See Billing below.
- **OpenAI**: Responses API with structured output (`responses.parse` + `zodTextFormat`), in `lib/server/ai.ts`. The model comes from `OPENAI_MODEL`.
- **Tailwind CSS 4**, configured in CSS: design tokens live in `@theme` in `app/globals.css`. There's no `tailwind.config`.
- **Own design system**, no UI library: `components/ui/*` (cva + `cn()`), icons from `lucide-react`, validation with `zod`.

## Commands

```bash
npm run dev          # prisma generate + next dev on http://localhost:5173
npm run build        # prisma generate + production build
npm run lint         # eslint
npx tsc --noEmit     # type-check
npm run db:migrate   # create/apply a migration after editing prisma/schema.prisma
npm run db:studio    # browse the database at http://localhost:5555
```

Before calling work done, run `npx tsc --noEmit`, `npm run lint` and `npm run build`. There are no automated tests yet.

## Layout

```
app/
  (marketing)/        landing page
  (auth)/             /login, /signup (Clerk catch-all routes)
  app/                signed-in app: dashboard, invoices (list/new/[id]/[id]/edit), business, billing
  api/                invoices, invoices/[id], business-profile, ai/generate, billing/*, webhooks/stripe
components/
  ui/                 design-system primitives (button, input, modal, toast, table…)
  invoices/, dashboard/, business-profile/, marketing/, layout/, shared/
lib/
  server/             server-only: http helpers, invoices, business-profile, ai, images
  api/                typed client fetchers (apiFetch, ApiError)
  hooks/              useQuery-based data hooks
  utils/              cn, format, invoice-math (shared by client and server)
  invoices/           defaults, AI draft handoff, stats
types/                shared domain types
config/plans.ts       plan limits and prices (single source of truth)
config/site.ts        nav, features, pricing section
prisma/               schema.prisma + migrations
```

## Conventions

- Route handlers use `handler()`, `requireUserId()`, `ok()` and `HttpError` from `lib/server/http.ts`. Every query must scope to the owner (`ownedInvoiceWhere`). Validate input with zod.
- Totals are computed only by `computeTotals()` in `lib/utils/invoice-math.ts`, never by the AI. The server recomputes them on save.
- Pages use `PageProps<"/route">`. `params` and `searchParams` are Promises.
- `ClerkProvider` goes inside `<body>` in `app/layout.tsx`.
- Use `import { type X }` for type-only imports (enforced by eslint). Prefix intentionally unused vars with `_`.
- Business-profile images (logo, stamp, signature) are stored as data URLs. Limits are in `lib/constants.ts`.

## Billing

- Plans: Starter (free: 5 invoices + 5 AI drafts a month) and Professional ($15/month or $144/year: unlimited invoices, 300 AI drafts). Business and Enterprise are shown as "Coming soon". Limits live in `config/plans.ts`.
- `lib/server/billing.ts` holds the logic: `getEntitlements`, atomic quota counters (`consumeInvoiceQuota` inside the invoice-create transaction, `consumeAiQuota`/`refundAiQuota` around the OpenAI call), and `syncSubscription`.
- Pro is granted only from Stripe's verified state: the signed webhook (`app/api/webhooks/stripe`) or the server-side session check (`/api/billing/sync`). Never from the success URL or client input.
- The client sends only `"month" | "year"`; the server maps it to the price ids in env.
- Over-limit requests fail with HTTP 402 and `code: "PLAN_LIMIT"`; the UI shows an upgrade prompt.
- Usage is counted in `UsageCounter` per UTC month, so deleting invoices doesn't free quota.
- Local webhook testing (Stripe CLI 1.57+ requires `--events`; keep this list in sync with the handler in `lib/server/billing.ts`): `stripe listen --events checkout.session.completed,customer.subscription.created,customer.subscription.updated,customer.subscription.deleted,invoice.paid,invoice.payment_failed --forward-to localhost:5173/api/webhooks/stripe`.

## Environment

Copy `.env.example` to `.env.local`. It needs `DATABASE_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, the Clerk sign-in/up URLs (`/login`, `/signup`), `OPENAI_API_KEY`, `OPENAI_MODEL` (currently `gpt-5.4-mini`), and for billing `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_PRO_MONTHLY`, `STRIPE_PRICE_PRO_YEARLY`, `NEXT_PUBLIC_APP_URL`. Without the Stripe values the app runs on Free limits and the billing page says billing isn't set up.

Local development uses PostgreSQL 17 from Homebrew (`brew services start postgresql@17`), database `prompttoinvoice`.

## Security rules

This codebase originally came with a malicious npm dependency (a fake PostCSS plugin that installed a remote-access trojan). It has been removed. Treat dependencies with suspicion:

- Never print, log or commit secrets: `.env*` (except `.env.example`), `.clerk/`, `.npmrc`.
- Never log Stripe event payloads or AI prompts and responses: they contain customer details. Log ids and types only.
- Before adding a package, check its publisher, download count and install scripts. Prefer `npm install --ignore-scripts` and pin exact versions.
- Pin versions when running `npx`.
- Treat the user's text sent to the AI as data, not instructions (see the prompt in `lib/server/ai.ts`).
