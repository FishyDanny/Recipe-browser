# RecipeBrowser

**Family recipes in one place, in Australian measures.** Convert a US recipe to Australian cups, spoons, grams and °C in one tap, scale it, cook from your phone, and see exactly what changed when someone in the family makes it their own.

[![CI](https://github.com/FishyDanny/Recipe-browser/actions/workflows/ci.yml/badge.svg)](https://github.com/FishyDanny/Recipe-browser/actions/workflows/ci.yml)
[![E2E (Playwright)](https://github.com/FishyDanny/Recipe-browser/actions/workflows/e2e-playwright.yml/badge.svg)](https://github.com/FishyDanny/Recipe-browser/actions/workflows/e2e-playwright.yml)
![Next.js](https://img.shields.io/badge/Next.js-App_Router-black?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-PostgreSQL-2D3748?logo=prisma&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)

The live demo at [recipe-browser-lime.vercel.app](https://recipe-browser-lime.vercel.app) runs an older build and does not yet include the features below.

![A US pancake recipe converted to Australian measures](docs/screenshots/03-aussie-way-desktop.png)

---

## Who it is for

The person in the family who keeps the recipes: screenshots of US food blogs, a photo of Nan's handwritten card in the group chat, and the version your sister swears is better. RecipeBrowser keeps them in one place, fixes the measures, and remembers how each version came about.

## What it does

**Cook it the Aussie way**

- Each recipe records whether it was written in Australian or US measures, because a cup is 250 ml here and about 237 ml in the US, and an Australian tablespoon is 20 ml against the US 15 ml.
- One tap converts a US recipe: cups of flour and sugar become grams, liquids become millilitres, US tablespoons become Australian spoons, sticks of butter and pounds become grams, °F becomes °C with a fan-forced figure, inches become centimetres.
- US names become the ones on Australian shelves: heavy cream to thickened cream, cilantro to coriander, scallions to spring onions, all-purpose flour to plain flour, baking soda to bicarbonate of soda, and more. Every converted line shows what it was.
- Australian recipes can be shown in US cups and ounces for friends overseas.

**Family recipe tree**

- Remix any recipe with a note on what you are changing. Your version stays linked to the original.
- Every recipe page shows the whole tree, from the original down through each remix.
- A comparison page lines up ingredients (same, changed, added, removed), details and method steps between a remix and its parent.

**Cooking and sharing**

- Scale servings; the ingredient list, method and Cook Mode stay in step.
- Cook Mode: one step at a time in large type, an ingredient checklist, timers offered for any step that gives a time, and the screen kept awake with the Wake Lock API.
- Share by an 8-character code or a QR code; the other person types the code into Import or the search bar.
- Likes, saves, ratings, comments and following other cooks.

**Planning the week**

- A weekly meal plan (`/plan`), and one shopping list filled from it: US recipes are converted to Australian measures, amounts are added only when ingredient, unit and measuring system match, and the list is grouped by supermarket aisle.

**Your data**

- Download everything you have added as JSON, or delete your account (confirmed with your password), from your profile page.

**Early access.** RecipeBrowser is a free early access build. There's no billing set up, so there's nothing to pay and no card to enter, and every feature above is included, the meal plan and shopping list too. It's still being worked on, so things may change; feedback goes to hello.campsitestudio@gmail.com. Private family cookbooks and a PDF cookbook are not built yet. Plans and limits stay typed in [`src/lib/plans.ts`](src/lib/plans.ts), and one flag, `EARLY_ACCESS = true`, switches off every limit that exists only because of a paid plan. Safety limits (rate limits, upload sizes) still apply, and Stripe stays off (checkout returns 503 unless `PAYMENTS_ENABLED=true`; no screen offers it).

**Limits.** Recipes are written by home cooks and conversions are kitchen estimates (a cup of flour is taken as 125 g). Nothing here is nutrition, allergy or food safety advice. During early access every recipe is public.

## Architecture

```
src/
├── app/                    # Next.js App Router pages and API route handlers
│   ├── recipes/[id]/       #   recipe page, edit, compare (what changed)
│   ├── pricing/            #   early access (no prices; the path stays /pricing)
│   └── api/                #   recipes, comments, ratings, likes, import codes, stripe (off)
├── components/             # UI, with colocated __tests__
│   ├── kitchen/            #   shared measures and servings state, Aussie toggle, method
│   └── recipe-form/        #   one form for create and edit
├── lib/
│   ├── measures.ts         #   Australian and US conversion and ingredient names
│   ├── recipe-diff.ts      #   what changed between two versions
│   ├── family-tree.ts      #   nesting the remix tree
│   └── plans.ts            #   plans, limits and the EARLY_ACCESS switch
├── services/               # data access and business logic
└── proxy.ts                # route protection, /admin role check
prisma/                     # schema, migrations, fictional demo seed
e2e/                        # Playwright specs
```

| Decision | Reasoning |
| --- | --- |
| Measure system stored per recipe | "1 cup" is ambiguous between countries, so conversion starts from what the author used, not from the unit name |
| Pure conversion and diff functions | The same code drives the recipe page, Cook Mode and the comparison page, and is unit tested without a browser |
| Recursive CTE for the family tree | One query walks up to the original and one walks down through remixes, with depth caps |
| Migrations are the source of truth | CI applies `prisma migrate deploy` to an empty database and fails if it differs from the schema |
| Random import codes rather than ids | Codes are public and regenerable, so they cannot be used to enumerate the catalogue |
| Story HTML sanitised on the server, zod and a profanity filter on input | sanitize-html cleans stories with an allowlist when saved and again when rendered, so the story is in the page's HTML; every write is validated, including edits |
| Rate limits in Postgres | One atomic upsert per request, keyed by user or client IP, so limits hold across serverless instances and restarts |
| Payments off by default | Stripe only runs with `PAYMENTS_ENABLED=true` and a key; otherwise checkout returns 503. The webhook maps every Stripe status, applies each event once and ignores out-of-order events |

## Tech stack

| | |
| --- | --- |
| **Framework** | Next.js 16 (App Router), React 19, TypeScript (strict) |
| **Data** | PostgreSQL, Prisma |
| **Auth** | Better Auth (email and password) |
| **UI** | Tailwind CSS v4, Fraunces and DM Sans, TipTap, Lucide |
| **Testing** | Jest and React Testing Library, Playwright, axe-core |
| **Ops** | Docker, GitHub Actions, Sentry (optional), Resend (optional) |

## Testing

```bash
npm test                 # Jest: conversion, diff, plans, API guards and components
npx playwright test      # Playwright: accounts, cooking, sharing, family tree
```

Playwright applies the migrations and reseeds its own database. Point `E2E_DATABASE_URL` at a scratch database.

## Running locally

Prerequisites: Node.js 20 or later, npm, and PostgreSQL (or Docker).

```bash
npm install
cp .env.example .env         # set DATABASE_URL and BETTER_AUTH_SECRET
npm run db:migrate:deploy    # apply the migrations
npm run prisma:seed          # optional: fictional family recipes and demo logins
npm run dev
```

Open <http://localhost:3000>. The demo logins are listed in [`prisma/seed.ts`](prisma/seed.ts); every person and recipe in the seed is fictional.

**With Docker** (hot reload, Postgres included): `npm run dev:docker`

**Production-like** (standalone runtime and Postgres): `docker compose up --build -d`

## Screenshots

| Home | Family recipe tree |
| --- | --- |
| ![Home](docs/screenshots/01-home-desktop.png) | ![Family recipe tree](docs/screenshots/04-family-tree-desktop.png) |
| **What changed** | **Cook Mode on a phone** |
| ![What changed](docs/screenshots/05-what-changed-desktop.png) | ![Cook Mode](docs/screenshots/10-cook-mode-mobile.png) |

## Further reading

- [`docs/AUDIT.md`](docs/AUDIT.md): product audit, changes and what is left
- [`docs/production.md`](docs/production.md): self-hosting and migrating an existing database
- [`docs/database-setup.md`](docs/database-setup.md): managed Postgres setup
- [`docs/vercel-deployment.md`](docs/vercel-deployment.md): deployment walkthrough

## Licence

[MIT](LICENSE) © Danny Li
