# Recipe Browser

**A social recipe-sharing platform — pass a recipe by QR code, rescale it to any serving size, and cook it hands-free.**

[![CI](https://github.com/FishyDanny/Recipe-browser/actions/workflows/ci.yml/badge.svg)](https://github.com/FishyDanny/Recipe-browser/actions/workflows/ci.yml)
[![E2E (Playwright)](https://github.com/FishyDanny/Recipe-browser/actions/workflows/e2e-playwright.yml/badge.svg)](https://github.com/FishyDanny/Recipe-browser/actions/workflows/e2e-playwright.yml)
![Next.js](https://img.shields.io/badge/Next.js-App_Router-black?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-PostgreSQL-2D3748?logo=prisma&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)

**▶︎ Live demo — [recipe-browser-lime.vercel.app](https://recipe-browser-lime.vercel.app)**

![Explore recipes](docs/screenshots/explore.png)

---

## Why I built it

Recipe sharing between friends is still screenshots and pasted links. Recipe sites bury the actual
method under a life story and three ad slots, and nothing survives the handoff — formatting breaks,
the quantities are for four when you're cooking for two, and your phone locks halfway through step
three.

Recipe Browser is built around that handoff. Every recipe carries a short alphanumeric import code
and a scannable QR code, so a recipe moves between people in one scan. Once it lands, ingredient
quantities rescale to your serving count, units convert between metric and imperial, and Cook Mode
holds the screen awake with large type while your hands are covered in flour. If you change the
recipe, you remix it — the new version keeps a link back to its parent.

## Features

**Sharing & discovery**

- **QR-code import** — every recipe has a unique import code; scan it or paste it to pull the recipe in
- **Explore feed** with Recent / Popular / Trending sorting and tag filtering
- **Search** across the catalogue, plus a "Surprise Me" random-recipe endpoint
- **URL-persisted filter state** (`nuqs`) — a filtered view is itself a shareable link

**Cooking**

- **Serving-size rescaling** — ingredient quantities recompute with `mathjs`
- **Metric ⇄ imperial unit conversion** (`convert-units`)
- **Cook Mode** — step-by-step, large type, held awake via the Screen Wake Lock API

**Social**

- Ratings, likes, favourites, threaded comments, and user following
- Public profiles listing a user's published recipes
- **Recipe remixing** — fork someone's recipe; the remix keeps a self-referential link to its parent

**Authoring**

- **Rich-text editor** (TipTap) for method and story, with image, colour, and underline extensions
- **Image upload with client-side cropping** (`react-easy-crop`)
- Structured ingredients, timings, difficulty, tags, and per-recipe FAQs
- SEO-friendly slug URLs generated from recipe titles

**Planning (Pro tier)**

- **Meal planner** — assign recipes across a week
- **Shopping list** — generated from planned recipes, with per-item checked state
- **Nutrition breakdown** per recipe
- Subscription billing through Stripe Checkout, with a customer portal and centralised feature gating

## Architecture

```
src/
├── app/                    # Next.js App Router — 20 pages + 26 API route handlers
│   ├── api/                #   recipes, comments, ratings, likes, favourites, follows,
│   │                       #   tags, import/[code], meal-plans, shopping-list,
│   │                       #   stripe/{checkout,portal,webhook,subscription-status},
│   │                       #   auth, health
│   ├── recipes/            #   list, detail, create, edit
│   ├── explore/            #   discovery feed
│   ├── import/[code]/      #   QR / import-code landing
│   ├── pro/                #   subscription upgrade
│   └── user/[id]/          #   public profiles
├── components/             # UI, with colocated __tests__
├── services/               # Data access + business logic (unit-tested in isolation)
├── emails/                 # Transactional email templates (Resend)
└── lib/                    # Auth, Prisma client, ingredient scaling, units, slugs,
                            # moderation, HTML sanitisation, Stripe, feature gating
prisma/schema.prisma        # 16 models: Recipe, Tag, Comment, Rating, Like, Favorite,
                            # MealPlan, ShoppingList(+Item), Sponsor(+Impression),
                            # User, Follows + Better Auth tables
e2e/                        # Playwright specs
```

**Design decisions worth calling out**

| Decision                                                            | Reasoning                                                                                                                                                           |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Service layer kept separate from route handlers                     | Business logic is unit-testable without HTTP or a database — `recipe-service.test.ts` runs against a mocked Prisma client via `jest-mock-extended`                  |
| `DOMPurify` on render, profanity filter on input                    | Rich-text authoring means storing user-authored HTML, so it is sanitised at the boundary (`SafeHTML.tsx`) and text is moderated on the way in (`lib/moderation.ts`) |
| Server Components by default, client islands only where interactive | Recipe pages ship almost no JS; the editor, Cook Mode, and QR scanner are the only client components                                                                |
| Random import codes rather than exposing IDs                        | Import codes are public — sequential IDs would let anyone enumerate the whole catalogue. Codes are also regenerable per recipe, so a leaked code can be revoked     |
| Self-referential `parentRecipeId` for remixes                       | Modelling forks as a recipe→recipe relation means remix lineage is queryable without a separate join table                                                          |
| Prisma `db push` in dev, `migrate deploy` in prod                   | Fast local iteration without migration churn, deterministic deploys                                                                                                 |
| Entitlements resolved in one module (`lib/feature-gating.ts`)       | Free vs Pro access is a single typed `FeatureAccess` object rather than scattered `if (isPro)` checks, so adding a gated feature touches one file                   |
| Stripe treated as the source of truth for subscription state        | Webhooks for `checkout.session.completed`, `subscription.updated/deleted`, and `invoice.payment_failed` reconcile local state instead of trusting the client        |

## Tech stack

|               |                                                  |
| ------------- | ------------------------------------------------ |
| **Framework** | Next.js (App Router), React, TypeScript (strict) |
| **Data**      | PostgreSQL, Prisma ORM                           |
| **Auth**      | Better Auth — email/password with sessions       |
| **UI**        | Tailwind CSS v4, TipTap, Lucide                  |
| **State**     | TanStack React Query, `nuqs` URL state           |
| **Testing**   | Jest + React Testing Library, Playwright         |
| **Payments**  | Stripe Checkout, customer portal, webhooks       |
| **Ops**       | Docker, GitHub Actions, Sentry, Resend           |

## Testing

```bash
npm test                # Jest — service + component unit tests
npx playwright test     # Playwright — end-to-end journeys
```

Unit tests cover the recipe service layer and six interactive components. Five Playwright specs cover
authentication, the full recipe lifecycle, social interactions, and middleware route protection. Both
suites run in GitHub Actions on every push.

## Running locally

**Prerequisites** — Node.js 20+, npm, and PostgreSQL (or just use Docker)

```bash
npm install
cp .env.example .env     # set DATABASE_URL and BETTER_AUTH_SECRET
npm run db:push          # apply the Prisma schema
npm run prisma:seed      # optional — seed sample recipes
npm run dev
```

Open <http://localhost:3000>.

**With Docker** — hot reload, Postgres included:

```bash
npm run dev:docker
```

**Production-like** — Next.js standalone runtime + Postgres:

```bash
docker compose up --build -d
```

## Screenshots

| Landing                            | Explore                                  |
| ---------------------------------- | ---------------------------------------- |
| ![Home](docs/screenshots/home.png) | ![Explore](docs/screenshots/explore.png) |

## Further reading

- [`ARCHITECTURE.md`](ARCHITECTURE.md) — system design
- [`docs/database-setup.md`](docs/database-setup.md) — managed Postgres setup
- [`docs/vercel-deployment.md`](docs/vercel-deployment.md) — deployment walkthrough
- [`docs/production.md`](docs/production.md) — production readiness checklist

## License

[MIT](LICENSE) © Danny Li
