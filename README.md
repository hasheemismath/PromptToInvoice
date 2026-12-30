# PromptToInvoice

PromptToInvoice turns a plain-language description of work into an invoice you can edit, save and print. It is aimed at freelancers and small businesses that bill in USD or EUR.

**Status:** in development. There are no automated tests yet.

![Dashboard with invoice totals and recent invoices](docs/dashboard.webp)

| Describe the work | Edit the details | Print or save as PDF |
| --- | --- | --- |
| ![Dialog for describing a job in plain language](docs/ai-prompt.webp) | ![Invoice form with a running total](docs/editor.webp) | ![Finished invoice](docs/invoice.webp) |

The screenshots use sample data.

## Origin and credits

This project is a rebuild of an existing app, **PromptToInvoice by Riveen_Official**. The product idea, the first version of the interface and the original text-to-invoice flow come from that app, which used JavaScript, Next.js, Express, MongoDB and Google Gemini.

The rebuild changed:

| Area | Original | This version |
| --- | --- | --- |
| Language | JavaScript | TypeScript in strict mode |
| Backend | Separate Express server | Next.js route handlers |
| Database | MongoDB with Mongoose | PostgreSQL with Prisma |
| AI | Gemini, with JSON requested in the prompt | OpenAI structured outputs checked against a Zod schema |
| Sign-in | Email and password with JWT | Clerk |
| Billing | None | Stripe subscriptions with monthly usage limits |

## Features

- Create an invoice draft from a plain-language description
- Create, edit, search, delete and print invoices
- Save a business profile with logo, stamp, signature and default tax rate
- See paid, outstanding and overdue amounts, kept separate for each currency
- Use a free plan (5 invoices and 5 AI drafts a month) or a paid plan (unlimited invoices and 300 AI drafts a month)

## How it works

1. The user describes the work, for example "10 hours of consulting for Acme at $120 an hour, due in 30 days".
2. The server checks the user's rate limit and monthly AI quota.
3. OpenAI returns data that matches a fixed schema. It is told to extract only what the text states.
4. The user reviews and edits the draft.
5. On save, the server validates the input and calculates the totals.

### Design decisions

- **The AI never calculates totals.** The server computes them in integer cents ([invoice-math.ts](lib/utils/invoice-math.ts)).
- **AI usage is counted before the OpenAI call and refunded if it fails.** A single conditional database statement stops parallel requests from passing the limit ([billing.ts](lib/server/billing.ts)).
- **Paid access comes only from Stripe.** Webhooks are signature-checked and de-duplicated, and the subscription is read again from Stripe, so late or out-of-order events are harmless ([webhook route](app/api/webhooks/stripe/route.ts)).
- **Every invoice query is limited to its owner** ([invoices.ts](lib/server/invoices.ts)).

## Tech stack

- Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4
- PostgreSQL, Prisma 7, Zod
- OpenAI Responses API
- Clerk for sign-in, Stripe for subscriptions

## Run it locally

You need Node.js 22.12 or later in the 22 series, or Node.js 24 or later, and a PostgreSQL database.

```bash
git clone https://github.com/hasheemismath/PromptToInvoice.git
cd PromptToInvoice
npm install
cp .env.example .env.local
```

Fill in `.env.local`, then create the tables and start the app:

```bash
npm run db:migrate
npm run dev
```

The app runs at http://localhost:5173.

### Environment variables

| Variable | Used for |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Sign-in |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Sign-in pages, `/login` and `/signup` |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | AI drafts. The model must support structured outputs |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Billing |
| `STRIPE_PRICE_PRO_MONTHLY`, `STRIPE_PRICE_PRO_YEARLY` | Prices for the paid plan |
| `NEXT_PUBLIC_APP_URL` | Redirects back from Stripe |

Without the Stripe values, the app still runs and everyone is on the free plan. Never commit `.env.local`.

To test Stripe webhooks locally:

```bash
stripe listen --events checkout.session.completed,customer.subscription.created,customer.subscription.updated,customer.subscription.deleted,invoice.paid,invoice.payment_failed --forward-to localhost:5173/api/webhooks/stripe
```

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run lint` | Run ESLint |
| `npm run db:migrate` | Create and apply database migrations |
| `npm run db:studio` | Browse the database |

## Project structure

```
app/          pages and API routes
components/   interface components
config/       plans, prices and site text
docs/         screenshots
lib/          server logic, API client, hooks and helpers
prisma/       database schema and migrations
types/        shared types
```

## Known limits

- The per-minute AI rate limit is held in memory, so it resets on restart and applies to one server only.
- Images are stored in the database, not in object storage.
- Only USD and EUR are supported.

## Licence

The original app's README named the MIT licence but did not include the licence text. Confirm the terms with the original author before reusing this code.
