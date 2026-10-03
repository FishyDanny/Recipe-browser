# RecipeBrowser product audit

Audited on 29 September 2026 by the Campsite Studios quality pass. The audit covered the `quality-pass` worktree, branched from local `main` at `f590dd0`.

Each finding is tagged with how it was checked:

- **[reproduced]**: I ran it locally and saw it happen.
- **[from code]**: I read the source but did not run the path.
- **[inferred]**: a reasoned conclusion that I did not directly confirm.

There is no live URL. The portfolio lists RecipeBrowser as "Private build". The GitHub repo `FishyDanny/Recipe-browser` is private. GitHub shows a newer commit on remote `main` ("docs: rewrite README for public release, add MIT license", 26 July 2026) that the local `main` ref does not have. That commit is not reflected in this audit.

---

## Who it's for

**One user:** a home cook in their 30s in suburban Brisbane. They cook dinner most weeknights for a partner and two kids.

**Where their recipes live now:**

- screenshots of US food blogs
- a family group chat where their mum sends photos of handwritten cards
- a few taste.com.au bookmarks

**What goes wrong:**

- They lose recipes.
- They can never find "Mum's version" of a dish.
- US recipes trip them up: cups, sticks of butter, and ingredient names like "heavy cream", "cilantro" and "scallions".
- They want a single place to keep a recipe, tweak it, pass it to a sibling, and cook from a phone propped on the bench.

## Core job

**In one sentence:** keep my family's recipes in one place, adjust them for how we cook, and hand one to someone else in seconds.

**The flow today, step by step:**

1. Sign up with email and password (`/register`).
2. Add a recipe (`/recipes/create`). This covers title, description, times, servings, difficulty, tags, and ingredients with a quantity and unit picker. It also covers steps with optional photos, a rich-text story, FAQs and a cover photo.
3. Open the recipe. Scale servings, switch Metric/Imperial, and open Cook Mode. Cook Mode has a full-screen checklist, a wake lock and servings.
4. Share it with its 8-character import code or a QR code. The other person types the code into the search bar or `/import`, or scans it, and lands on the recipe.
5. The other person likes, favourites, rates, comments, or **remixes** it. A remix is a copy linked to the original, which opens in the editor.
6. Browse Recent, Popular and Trending, filter by tag, use Surprise Me, and view profiles and follows.

## Current state (verified)

**Environment:** Node 24, npm 11, Postgres 16 in Docker (project `rbquality-audit`, port 5532), app on port 5500. Everything was torn down afterwards.

| Check | Command | Result |
| --- | --- | --- |
| Install | `npm ci` | OK. 1024 packages. `npm audit --omit=dev`: 35 vulnerabilities (2 critical: `next`, `better-auth`; 19 high including `mathjs`, `nanoid`, `prisma`) |
| Schema | `npx prisma db push` | OK |
| Seed | `npx tsx prisma/seed.ts` | OK. 12 tags, 3 users, 14 recipes, 21 likes, 15 favourites, 11 comments, 10 ratings |
| Unit tests | `npx jest` | **21 passed, 4 skipped** (6 suites passed, 1 skipped: `CommentsSection.test.tsx:19` is `describe.skip`) |
| Type check | `npx tsc --noEmit` | **Pass**, 0 errors. No explicit `any` found in `src`, `e2e` or `prisma` |
| Lint | `npm run lint` | **0 errors, 3 warnings**: unused `registered` (`src/app/login/page.tsx:20`), missing hook dependency (`src/components/MealPlanner.tsx:55`), unused `recipeTitle` (`src/components/OrderIngredientsCard.tsx:56`) |
| Build | `npm run build` | **Fails** without `STRIPE_SECRET_KEY`: "Neither apiKey nor config.authenticator provided", then "Failed to collect page data for /api/stripe/checkout". It passes with a non-functional placeholder string (31 routes) |
| E2E | Repo Playwright suite, run through a scratch config (port 5501, separate `e2e` database) | **1 passed, 5 failed.** All 5 time out on `input[placeholder="Gordon Ramsay"]`. The register placeholder is now `gordonramsay`, so the suite has been stale since the username change |
| CI (GitHub, read-only) | `gh run list` | CI and E2E both **fail on `main`** for `f590dd0` and the later README commit. The CI log shows the same Stripe build error |
| Lighthouse 12, mobile | `/`, `/recipes/thai-green-curry-with-jasmine-rice`, `/pro` | Accessibility 89 / 80 / 92. Performance 70 / 82 / 74. Best practices 100. SEO 100. Simulated LCP 38.4 s on `/` and 35.0 s on `/pro` (slow-4G simulation). I did not identify the cause: these runs came before any base64 photo was uploaded, and `/pro` has no photos. `/pro` renders client-side behind `Suspense` because it uses `useSearchParams` |

**What works [reproduced]:**

- Browsing: home (Trending, Community Favourites, Fresh from the Kitchen), `/recipes` with Recent/Popular/Trending sorts, tag chips and an empty-search state ("No recipes found" plus "Clear Search").
- Recipe detail by slug.
- `/api/health` returns ok.
- Unknown routes return 404.
- Registering a new local user signs them straight in (the email is not verified).
- Like, favourite, rate and comment all write to the database.
- Remix creates `remix-of-creamy-tuscan-chicken-pasta` with its parent link and opens the editor.
- A recipe created through the API gets an upper-case import code (`Q4CJ6T0V`), and `/api/import/<code>` resolves it.
- Servings scaling works (4 to 8 doubles every numeric quantity).
- Cook Mode opens, checks off ingredients and steps, keeps progress in localStorage, and scales servings.
- No horizontal overflow on any tested page at 1440 or 375 wide.
- Security headers are set: X-Frame-Options DENY, nosniff and Referrer-Policy.

## Broken or unfinished

Items 1 to 5 are **blockers**.

1. **Blocker [reproduced]: a commenter's avatar covers the top of every recipe page that has comments.**
   - **Cause:** `src/components/CommentsSection.tsx:245`. The avatar wrapper has no `relative`, so the `fill` image at line 247 sizes itself to the page instead.
   - **What you see:** at 1440 wide, a 1440 x 820 stock portrait of the seeded "Marcus Chen" hides the recipe photo, title, author, Cook Mode button and the first ingredients (screenshot of the Thai curry page). At 375 wide it covers the hero and title on the Tuscan pasta page.
   - **Side effect:** in automated tests, the image intercepts clicks on the Metric/Imperial toggle.
   - **Also:** `comment.author.image` is not passed through `sanitizeImageSrc`.
2. **Blocker [reproduced]: the production build fails without a Stripe key.**
   - **Cause:** `src/lib/stripe.ts:3` calls `new Stripe(process.env.STRIPE_SECRET_KEY!)` at import time.
   - **Effect:** CI is red on GitHub for the same reason. The Dockerfile runs `npm run build` with no key, so a Docker build would hit the same error **[inferred]**.
   - **Fix:** create the client lazily, and return a 503 "Pro is not available yet" while payments are off.
3. **Blocker [reproduced]: the migrations do not match the schema.**
   - `prisma/migrations/20260514235313_rating_to_5_scale/migration.sql` is not SQL. It is a captured PowerShell error message saved as UTF-16 text.
   - `prisma migrate deploy` on an empty database reports success.
   - A `prisma migrate diff` against `schema.prisma` then shows these are still missing: `Recipe.slug`, `Recipe.difficulty`, the sponsor columns, all four Stripe user columns, and the tables `sponsor`, `sponsor_impression`, `meal_plan`, `shopping_list` and `shopping_list_item`.
   - `docs/production.md` tells self-hosters to run `npm run db:migrate:deploy`, which would produce a database the app crashes against. CI and E2E use `db push`, which hides the problem.
   - `prisma/migrations/manual_rating_to_5_scale.sql` sits loose outside the migrations system.
4. **Blocker [reproduced]: seeded users cannot sign in.**
   - **Cause:** `prisma/seed.ts:599` writes `user.password`, but Better Auth reads credentials from the `account` table, and the seed creates 0 `account` rows.
   - **What you see:** signing in as a seeded user returns 401 `INVALID_EMAIL_OR_PASSWORD`, and the server logs "Credential account not found".
   - **Impact:** the demo cannot use the seeded cooks.
5. **Blocker [reproduced]: `/admin` is public.**
   - `src/app/admin/page.tsx` has no session or role check (the schema has no role field). An anonymous visitor gets the "Admin Dashboard" with sponsor analytics.
   - **Related [from code]:** `src/app/api/sponsor-impressions/route.ts` takes an unauthenticated, unvalidated body, including a client-supplied `userId`. Anyone can inflate sponsor metrics.
6. **Major [reproduced]: likes, favourites and ratings do not show on slug URLs.**
   - **Cause:** `src/app/recipes/[id]/page.tsx:196-199` passes the URL param (now a slug) to `getUserInteractions`, which looks up by recipe id.
   - **What you see:** after liking, favouriting and rating 4 stars, reloading `/recipes/creamy-tuscan-chicken-pasta` shows none of them. The id URL `/recipes/cmumgty...` shows the 4 stars and the active favourite.
   - **Worse:** the like button toggles on the server. I clicked "like" on a recipe I had already liked (it showed as not liked on the slug URL). The UI showed liked, but the server had *removed* the like.
   - **Same pattern [from code]:** lines 110 and 143 filter the comment author's rating badge by `recipeId: idOrSlug`.
7. **Major [reproduced]: import codes from the seed do not work.**
   - **Cause:** `prisma/seed.ts:636` uses `nanoid(8)`, which produces mixed case plus `-` and `_`. The import route and page upper-case the input and only accept `[A-Z0-9]{8}`.
   - **What you see:** `SCpOvmFn` returns 404 and `LEFY2m_N` returns 400. Only codes that happen to be all upper case (such as `D8PZ68WI`) work.
   - Codes for recipes created in the app are fine.
   - `scripts/seed.ts` (a second, older seed) uses fixed mixed-case codes such as `MstChf01`.
8. **Major [reproduced]: the ratings API can be bypassed.**
   - `src/app/api/recipes/[id]/comments/route.ts:47,51` upserts `parseInt(rating)` without the 1 to 5 check that `/rating` enforces.
   - A signed-in POST with `rating: 99` returned 200 and stored 99.
   - There is no database CHECK constraint.
9. **Major [reproduced]: photos are stored as base64 in Postgres, with no size limit.**
   - **Code:** `src/app/recipes/create/page.tsx:107-124` (FileReader data URL). `src/schemas/recipe.ts:36` is `z.array(z.string())`.
   - **Measured:** one 3.5 MB photo became a 4.7 MB `photos` column. It pushed the `/recipes` HTML from 323 KB to **9.8 MB**, because the list query selects `photos` and the data URL is rendered into the card.
   - Comment photos work the same way.
10. **Major [from code]: every `*.vercel.app` site is a trusted auth origin.**
    - `src/lib/auth.ts:65` adds `https://*.vercel.app`. Better Auth 1.4.10 supports wildcards (`dist/auth/trusted-origins.mjs`).
    - Any site deployed to Vercel therefore passes the origin (CSRF) check and callback-URL validation.
    - Lines 160-163 also trust whatever host the request claims (`x-forwarded-host`).
11. **Major [reproduced]: password reset tokens are written to the server log.**
    - With no `RESEND_API_KEY`, `src/lib/auth.ts:107` logs the reset token, and the forgot-password request still reports success. I confirmed one "Reset token" line in the server log (the token was not copied anywhere).
    - Mail is sent from `onboarding@resend.dev` (line 116), which only delivers to the Resend account owner.
    - Email verification is sent but not required, so accounts are unverified.
12. **Major [reproduced]: the Pro page sells features that do not exist.**
    - `src/app/pro/page.tsx:20-44` lists advanced search (diet, macros, allergens), offline access, ad-free cook mode, unlimited favourites, meal planner, shopping list and nutrition.
    - What exists:
      - The free 20-favourite limit (`FREE_FAVORITES_LIMIT`) is never enforced.
      - `MealPlanner` and `ShoppingList` are built but not rendered on any page.
      - `NutritionBreakdown` always receives `nutrition={null}` (`src/app/recipes/[id]/page.tsx:421-426`), so a Pro user would see "Nutrition data not available".
      - There is no offline mode and no ads.
    - Prices are shown as bare `$6.99/mo`, `$59.99/yr` (US-style, no GST note).
    - The subscription status fetch runs inside `useState(() => ...)` (line 50).
    - The Subscribe buttons look like a live checkout.
13. **Major [reproduced]: the "Order Ingredients" affiliate claim is untrue.**
    - `src/components/OrderIngredientsCard.tsx:25-62` builds plain search URLs to amazon.com, instacart.com and walmart.com. They carry no affiliate tags, and none of these services deliver groceries in Australia.
    - Line 91 still says "Affiliate links. We may earn a commission". This is a misleading-conduct risk under Australian Consumer Law.
14. **Major [reproduced]: unit conversion is not useful for Australian or US recipes.**
    - `src/components/RecipeIngredients.tsx:180-193` only converts g, kg, ml and l.
    - On the Thai curry, Imperial gives "14.11oz", "13 1/2 fl-oz", and "28 1/4oz" at 8 servings. It should give lb and oz.
    - `cup` and `tbsp` never change. There is no knowledge that an Australian tablespoon is 20 ml and a cup is 250 ml, versus the US 14.8 ml and 236.6 ml.
    - Litres convert to gallons.
15. **Major [reproduced]: the desktop logo appears in the mobile bottom bar.** At 375 wide the "Recipe Browser" logo link renders inside the bottom nav (98 x 124 px), overlapping the Home tab and spilling below the bar. It is supposed to be hidden by `hidden md:flex` (`src/app/layout.tsx:40`).
16. **Major [from code]: editing a recipe skips validation and moderation.**
    - `src/app/api/recipes/[id]/route.ts:42-95` (PUT) has no Zod validation and no profanity check.
    - It passes `photos` through raw and saves unsanitised story HTML.
    - Moderation on create can therefore be bypassed by editing afterwards.
17. **Minor [reproduced]: some seed comments are on the wrong recipes.**
    - `prisma/seed.ts:737-738` are off by one. Beef Rendang shows an overnight-oats comment, and Honey Garlic Roast Chicken shows a lemon-egg soup comment.
    - The Unsplash photos for Beef Rendang and Greek Lemon Orzo Soup render as blank grey cards.
    - Seed avatars are Unsplash portraits of real people, used as fictional users.
18. **Minor [from code]: `/api/recipes` GET ignores `search`.** It only pages by `createdAt`, so the (unmounted) `MealPlanner.tsx:79` recipe search would return the newest recipes, not matches. I reproduced this indirectly: `?search=Tuscan` returned Greek Lemon Orzo Soup first.
19. **Minor [from code]: the rate limiter shares one budget per IP across endpoints.** `src/lib/rate-limit.ts` keeps one bucket per IP in memory, shared by recipe GET (60 per minute), create (10 per minute) and comments. On serverless it does little.
20. **Minor [from code]: dead and duplicate code.**
    - `src/app/recipes/create/CreateRecipeForm.tsx` (754 lines) duplicates `page.tsx` and is never imported.
    - `createRecipeAction` (`src/actions/recipe-actions.ts:21-30`) calls `redirect()` inside `try/catch`, which would swallow the redirect. It is unused.
    - The `middleware` file convention is deprecated in Next 16 (build warning).
    - `next start` warns because the config uses `output: 'standalone'`.
    - The canonical URL is hard-coded to `https://recipebrowser.dev` (`src/app/recipes/[id]/page.tsx:52`).
21. **Minor [reproduced]: remixes lose metadata.** Remixes drop tags and difficulty (`src/services/recipe-service.ts:147-176`). The remix showed 0 tags.
22. **Minor [from code]: no account deletion or data export.** The privacy policy (`src/app/privacy/page.tsx`) does not mention the Australian Privacy Principles, processors (Stripe, Sentry, Resend) or a contact. Both it and the terms say "Last updated: May 2026" and are generic.

## UX weak spots

1. **Cook Mode keyboard behaviour [reproduced].** Escape does not close it. 35 of 40 Tab presses left the overlay. There is no `role="dialog"` and no focus trap (`src/components/CookMode.tsx:184`). It is a long checklist rather than one step at a time, and has no timers. Wake lock status shows as a raw "Wake lock: inactive" line.
2. **Recipe History is hover-only [reproduced].** The panel is shown with `group-hover` (`src/app/recipes/[id]/page.tsx:292-297`). Focus plus Enter did not open it, and touch devices have no hover. Remix lineage is the most distinctive feature, and it is hidden.
3. **Missing form labels [reproduced].**
   - Register: labels are not tied to inputs (`src/app/register/page.tsx:61-105`). The username field's accessible name is its placeholder, "gordonramsay".
   - Create recipe: 8 of 11 fields have no accessible name at all (title, description, the three number fields for times and servings, the unit select, the file input, and the story). Three more rely only on a placeholder ("Search tags...", "Qty", "Item name").
   - Recipe page: the servings input has no label (`src/components/RecipeIngredients.tsx:256`).
   - Comments: the textarea has no label, and the send button has no name.
   - Like and favourite buttons are an icon plus a number, with no label.
   - Lighthouse flags `label`, `button-name` and `link-name`.
4. **Low contrast [reproduced].** Lighthouse found 25 low-contrast elements on `/`, 21 on a recipe page and 35 on `/pro`. The worst are stone-400 on stone-50 metadata, 10 px emerald footnotes and the green-on-green hero.
5. **Home page [reproduced].**
   - The hero is a stock three-column feature grid ("Easy Sharing / Save Favourites / Cook Together").
   - Section rows scroll sideways, so the fourth card is cut off at 1440 wide.
   - "Community Favorites" showed only 2 stretched cards.
   - US spelling ("Favorites") appears throughout the UI.
6. **Recipe page layout [reproduced].**
   - The two-column grid pairs the ingredient list with a tall green "Order Ingredients" card.
   - A "Nutrition Breakdown / Upgrade to Pro" box sits beside the instructions.
   - Both push the actual method down and read as ads.
   - The "Skip to Recipe" link exists because the story and FAQs come first.
7. **Stale counts [from code].** The recipe detail is cached for 120 s (`unstable_cache`). Counts refresh through `revalidateTag`, but interaction state is per-request, so it can disagree with the counts.
8. **Unclear unit toggle [reproduced].** The toggle label shows the current system ("Metric") rather than the action, and imperial output uses decimals ("14.11oz", "10.58oz").
9. **Mobile [reproduced].** The bottom bar is correct apart from the logo leak (item 15 above). The "Me" tab is a grey circle with no avatar. There is no page-level horizontal overflow at 375.
10. **Pro copy [reproduced].** "Unlock the full potential of your kitchen" is banned-style copy, and a crown icon plus "RECOMMENDED" badge sits on a plan that cannot be delivered.

## Owner's uncommitted work in the original checkout (read-only look, not touched)

`git -C ../recipe_browser diff` shows what looks like a redesign in progress. It is not in this branch.

**Keep:**

- A "Social Table" palette (warm `#FFFCF8`, terracotta `#E76F51`, sage `#2A9D8F`, ink `#264653`, sand, blush).
- DM Sans with DM Serif Display through `next/font` (`globals.css`, `layout.tsx`).
- A floating pill-shaped desktop nav.
- Redesigned `RecipeCard`: 4:3 image, serif title, read-only stars.
- A `readOnly` mode for `StarRating`.
- A `Loader2` spinner in `SurpriseMeButton`.
- Cumulative "Load More" pagination on `/recipes` (new untracked `LoadMoreButton.tsx`, `PAGE_SIZE = 12`).

**Also untracked:** a 115 KB `mockup.html` ("Full Site Mockup"), six Gemini GitHub workflows plus `.github/commands/*.toml`, and `.gitignore` entries for `.gemini/` and `gha-creds-*.json`.

**Conflicts with the quality-pass rules; recommend dropping these:**

- A hard-coded "Live Now / 342 viewing / Sofia is making Souffle Pancakes" banner. No live feature exists.
- A "Trending Chefs" strip with invented recipe and follower counts ("12.3k followers").
- Emoji section icons (fire, star, speech bubble, chef).
- The card's floating heart button has no click handler, and it fills whenever the recipe has any favourites at all.
- The desktop nav drops Import.

**Recommendation:** keep the palette, typography, card layout and pagination. Remove the fabricated social proof and the emoji.

## Competitors

All checked on 29 September 2026. Prices are AUD unless marked.

| Product | What it is | Price | Notes |
| --- | --- | --- | --- |
| taste.com.au | 50,000+ editorial recipes, free, ad-supported | Free | Recipe-to-cart into **Coles Online** across all recipes (12-year Coles partnership). This is the local incumbent for "order the ingredients" |
| Paprika 3 (iOS) | Personal recipe manager: web import, scaling, conversion, meal plan, pantry, grocery lists by aisle, offline | iOS A$7.99 one-off | Private library only, no social or remix features |
| Mela | Recipe manager with cook mode, timers, scanning and iCloud sharing | Mac: free download, Mela+ A$22.99 (iOS price not checked) | Shared iCloud libraries, but no public community |
| Samsung Food | Social recipe saving, meal planning, shopping lists | Free; Food+ reported at A$9.99/month (single source, not verified in store) | Closest to RecipeBrowser's social angle, with a huge catalogue |
| Crouton | Apple-only recipe keeper | US$24.99 one-off Plus, US$14.99/year Discover (AUD store price not found) | Import-focused |
| Plan to Eat | Recipe clipper, meal planner and shopping list | US$5.95/month or US$49/year | Planner-first, web and app |
| Cookidoo | Thermomix recipe platform | A$89/year | Only for Thermomix owners |

**Where RecipeBrowser is genuinely different:**

- **Remix lineage:** a recipe copied and changed stays linked to its original.
- **Short import codes and QR for passing a recipe hand to hand.**

None of the apps above present recipes as a family tree of versions.

**Where it is not different:** scaling, cook mode, meal plans and shopping lists are table stakes, and Paprika does them better for A$7.99 once.

**Australian measures:** I could not find evidence that Paprika, Mela or Samsung Food apply Australian measures (20 ml tablespoon, 250 ml cup) or rename US ingredients for Australians. Standalone converters such as KitchenConvert do handle AU measures. This is a possible gap, not a confirmed one.

**Sources:**

- [Paprika, App Store AU](https://apps.apple.com/au/app/paprika-recipe-manager-3/id1303222868)
- [Mela, App Store AU](https://apps.apple.com/au/app/mela-recipe-manager/id1568924476)
- [Samsung Food+ (GadgetGuy AU)](https://www.gadgetguy.com.au/samsung-food-plus-app-subscription-ifa-2024/)
- [Crouton review (Pann)](https://www.pann-app.com/blog/crouton-app-review)
- [Plan to Eat pricing](https://learn.plantoeat.com/help/how-much-does-plan-to-eat-cost)
- [Cookidoo AU subscription](https://thermomix.com.au/blogs/blog/cookidoo-subscription)
- [taste.com.au Recipe to Cart (Mediaweek)](https://www.mediaweek.com.au/taste-com-au-unveils-major-overhaul-with-expanded-coles-integration)
- [Australian tablespoon explainer (KitchenConvert)](https://kitchenconvert.io/blog/australian-recipe-measurements)

## Monetisation model

**Who pays:** the household "keeper" who runs the family's recipes, not casual browsers.

**Planned pricing (not live, payments stay off):**

- **Free:** browse, save unlimited recipes, create, remix, share by code or QR, cook mode, scaling, and AU/metric conversion. The free tier has to carry the community, or remixes have nobody to remix.
- **Family plan: A$4.99 a month or A$39 a year, GST included.** A private family cookbook for up to 6 members, with:
  - private recipes and remixes visible only to the family
  - a weekly meal plan
  - a shopping list merged across the week, grouped by supermarket aisle
  - print or PDF export of the family cookbook

**Why they would pay:** the family cookbook is emotional and sticky (Mum's recipes, versioned), and it is shared, so one payer covers several people. That pricing sits under Samsung Food+ and in line with Plan to Eat. Cookidoo shows Australians already pay A$89 a year for recipes tied to a real need.

**Optional later income:** genuine affiliate or "recipe to trolley" links (Woolworths or Coles), only once a real program is approved. Sponsored recipes only with clear labelling and a protected admin.

**Gates before charging anything:**

- Show AUD prices with GST included on every price. The current page shows bare `$6.99`.
- Remove or fix every claim that is not true today: the Pro features list and the "Affiliate links" note.
- **Account recovery:** password reset from a verified domain sender, no token logging, and required email verification. Paying users must be able to get back in.
- **Privacy:** an APP-compliant privacy policy naming processors (Stripe, Sentry, Resend), account deletion and data export, and a policy for photos of family members.
- **Security:** protect `/admin`, drop the `*.vercel.app` trusted origin, and patch the critical `next` and `better-auth` advisories.
- **Nutrition and allergens:** do not sell nutrition or "allergen filters" on user-written recipes without clear "estimate only, not advice" wording. Allergen filtering carries real liability.
- **Stripe:** handle a missing key cleanly (no build crash), and add a subscription state machine and webhook tests before real money.

## Signature features

1. **"Cook it the Aussie way".** When a recipe is added or imported, it detects US measures and converts them to Australian ones:
   - cups to 250 ml, tablespoons to 20 ml
   - sticks of butter and pounds to grams
   - °F to °C

   It also swaps US ingredient names for local ones: heavy cream becomes thickened cream, cilantro becomes coriander, scallions become spring onions, and all-purpose flour becomes plain flour. The original stays one tap away. This fixes a real, specific pain for Australian cooks using US blogs. I found no evidence that the main recipe apps do it (see Competitors).
2. **Family recipe tree.** It builds on the existing remix system:
   - a visible, tappable lineage ("Nan's original, then Mum's, then yours")
   - a side-by-side "what changed" diff of ingredients and steps between a remix and its parent
   - private family trees in the paid plan

   Together with the existing import code and QR, it becomes "hand this recipe to your sister, and see how she changed it".

## Revenue potential

**Score: 3 / 10.**

- **Market:** consumer recipe apps are crowded. The Australian default is free (taste.com.au with Coles trolley integration, supermarket sites, and Instagram). The strong paid players are cheap one-off purchases (Paprika A$7.99).
- **Willingness to pay** is low for a new social recipe site with no catalogue. Community products need a large audience before anything is worth paying for, and this one has 3 seeded users.
- **The best paid angle** is the private family cookbook, which is narrower but has real emotional value.
- **Distance to chargeable is long:**
  - five blockers, including a page-covering avatar, a build that fails without Stripe, broken migrations, a public admin page, and seed users who cannot log in
  - most advertised Pro features do not exist
  - an untrue affiliate disclosure
  - no AUD pricing
  - no account recovery sender
- **Legal gates** are moderate: privacy and APP, ACL claims, and nutrition or allergen wording.

It is a solid, well-typed codebase (strict TypeScript, no `any`, passing unit tests), so it would make a good portfolio piece. As a business it would need the family angle, and a lot of distribution, to earn meaningful money.

## Demo video plan (75 seconds)

**Needs these fixes first:**

- the avatar overlap (item 1)
- seed logins (item 4)
- seed import codes (item 7)
- interaction state on slug URLs (item 6)
- ideally the owner's redesign without the fake social proof

**Fictional seed data needed:**

- Three cooks with drawn or illustrated avatars (not real people's photos): "Nan Pearl" (the original), "Kate" (her daughter), "Sam" (the viewer).
- About 10 original recipes written for the demo, in Australian measures and names:
  - Nan's Lamb Shanks
  - Golden syrup oat biscuits (original wording)
  - a US-sourced "Buttermilk Pancakes" in cups and °F, to show the conversion
- One remix chain: Nan's shanks, then Kate's slow-cooker version with changed quantities.
- Real food photos taken for the project, or licensed stock stored locally (not hotlinked).
- Demo logins live in `prisma/seed.ts`. Do not put them on screen.

**Steps:**

1. (0-6 s) Home at 1440 wide. Brand, search bar, "Fresh from the kitchen" row.
2. (6-14 s) Open "Nan's Lamb Shanks". Scroll past the story to the ingredients.
3. (14-22 s) Scale 4 to 8 servings. Quantities update. Toggle units.
4. (22-32 s) Tap "Recipe history". Show "Kate's slow-cooker version" and the changes.
5. (32-40 s) As Sam, tap Remix. The editor opens pre-filled. Change one ingredient and save.
6. (40-50 s) Open the US pancake recipe. One tap switches to "Aussie way": cups become ml or grams, °F becomes °C, buttermilk gets a local note.
7. (50-58 s) Share: show the 8-character code and the QR code.
8. (58-66 s) Switch to a 375-wide phone frame. Type the code in Import, and the recipe opens.
9. (66-75 s) Start Cook Mode on the phone. Keep-screen-on, tick two ingredients, move a step along. End on the logo.

**Running it locally for recording** (Windows, ports 5500 to 5599). Postgres runs in Docker on 5532, not 5432.

```bash
npm ci
docker run -d --name rb-demo-db -e POSTGRES_DB=recipe_browser -e POSTGRES_USER=recipe_browser \
  -e POSTGRES_PASSWORD=recipe_browser -p 5532:5432 postgres:16-alpine
cp .env.example .env
```

Then edit `.env`:

- Both database URLs use `localhost:5532`.
- `BETTER_AUTH_URL` and `BETTER_AUTH_TRUSTED_ORIGINS` are `http://localhost:5500`.
- `BETTER_AUTH_SECRET` is a fresh random value.

```bash
npx prisma db push
npx tsx prisma/seed.ts
npm run build                                           # no Stripe key needed any more
npx next start -p 5500                                  # or node .next/standalone/server.js with static copied
```

Since the quality pass, use `npx prisma migrate deploy` instead of `db push`, and the demo driver in `scripts/demo/record-demo.mjs`.

## Changes made

Implemented on `quality-pass` on 29 September 2026. Commits after the audit, oldest first.

**Correction to the audit.** Item 3 named the wrong file. `20260514235313_rating_to_5_scale/migration.sql` is valid SQL (it halves 1 to 10 ratings). The captured PowerShell error was the loose `prisma/migrations/manual_rating_to_5_scale.sql`, which is deleted. The real gap was that the history never included anything added with `db push`.

| Commit | What changed |
| --- | --- |
| `e58e99d` | Stripe client created lazily. Checkout, portal and webhook return 503 "Payments aren't switched on yet" unless `PAYMENTS_ENABLED=true` and a key are both set. `next build` passes with no Stripe key. |
| `6a27ccd` | next 16.1.1 to 16.3.7 and better-auth 1.4.10 to 1.7.6 (both within their major versions). `npm audit` went from 40 findings (2 critical, 22 high) to 3 high. |
| `cbfe87c` | Corrective migration `20260929010000_sync_schema_with_datamodel`, generated against a shadow database, with slugs backfilled before NOT NULL. A second migration adds `user.role`, `Recipe.measureSystem`, `Recipe.remixNote` and a CHECK keeping ratings between 1 and 5. Applied history is not rewritten. CI now runs `migrate deploy` and fails on drift. `docs/production.md` explains how to baseline a database made with `db push`. |
| `4e57775` | New fictional seed (Nan Pearl, Kate, Sam, Tom, Casey and an admin; 12 original recipes, 3 in US measures; a remix tree). Seed users get Better Auth credential rows and can sign in. Fixed upper-case share codes (for example `PANCAKE5`). Removed the stale `scripts/seed.ts`. Added the account columns Better Auth 1.7 checks for. |
| `6776a08` | `/admin` requires the admin role (checked in the database). Sponsor impressions are validated, take the user from the session, require a sponsored recipe and are rate limited. No wildcard or request-host trusted origins. Reset and verification emails never log tokens; the sender comes from `EMAIL_FROM`; names are escaped in email HTML. Profile updates are validated and avatars cropped to 256 px. This commit also picked up staged deletions: the old Pro page, the Amazon/Instacart/Walmart card, the nutrition upsell, `feature-gating.ts`, the duplicate `CreateRecipeForm.tsx`, the old edit form and the 6.6 MB `icon.png`. |
| `7b9b4c0` | Likes and saves send the wanted state and return the real count (idempotent). Comment ratings, the rating route and edits are validated with zod, and edits are moderated. Photos are shrunk in the browser and capped on the server; lists use `/api/recipes/[id]/cover` instead of inline data URLs. Comment avatars fixed (initials in a positioned wrapper). Remixes copy tags, difficulty and measure system. `/api/recipes` honours `search`. Per-endpoint rate-limit buckets. The skipped comments test runs again. |
| `4fb6c56` | **Cook it the Aussie way** (`src/lib/measures.ts`, with tests). Replaces the metric/imperial toggle. Cook Mode is a proper dialog and shows one step at a time. |
| `2be875e` | **Family recipe tree** and the what-changed page (`src/lib/family-tree.ts`, `src/lib/recipe-diff.ts`, with tests). The recipe page looks interactions up by id, puts the method before the story, and has accessible share and remix dialogs. |
| `75f7313` | `/pricing` with planned pricing; `/pro` redirects there. Plans and limits in `src/lib/plans.ts` with tests. |
| `1939b62` | Kitchen design: warm paper palette with terracotta and herb green through the theme tokens, Fraunces and DM Sans, index-card covers for recipes without photos, initials avatars, a new home page, labelled forms, one shared create and edit form, the logo leak fixed. |
| `502d609` | Reworded steps are paired in the comparison; Family plan card on the profile; plain privacy (APPs, processors, contact) and terms (no attempt to exclude consumer guarantees). |
| `35d4497` | Playwright suite rewritten (12 tests). It found and this commit fixed: `/admin` streamed a 200 for non-admins (now a real 404 from the proxy), registration did not refresh the header, and a save during an in-flight like was dropped. |
| `d5e8df8` | Removed mathjs (and the unused convert-units) from the client; removed the root loading skeleton; metadata in the head; `metadataBase` for canonical links; a real screenshot on the home page. |
| `76316fa` | README rewritten to match the app; new screenshots; the Vercel guide no longer recommends `*.vercel.app`; millilitre equivalents beside converted spoons; cups inside method steps converted. |
| `f984406`, `3976aec` | Demo driver in `scripts/demo/`; E2E stability. |
| `efbb39f` | Unknown recipes return a real 404 status (the recipe loading skeletons, which made Next stream a 200 before the page could call `notFound()`, are removed); the cover route no longer redirects to stored web addresses; the Vercel guide gives the safe migration order for a database made with `db push`. |

### Signature features

1. **Cook it the Aussie way.** Every recipe stores whether it was written in Australian or US measures. US cups of dry goods become grams (flour 125 g, white sugar 200 g, brown sugar 220 g, butter 227 g and so on), liquids become millilitres, US tablespoons become Australian spoons with the millilitre figure (never "1 tbsp" for 1 tbsp), sticks and pounds become grams, °F becomes °C with a fan-forced figure, inches become centimetres, and US names become Australian ones (heavy cream, cilantro, scallions, bell pepper, all-purpose flour, baking soda, kosher salt, Monterey Jack and more). Each converted line shows what it was. Australian recipes can be shown in US cups and ounces. The create form suggests US measures when it sees sticks, pounds, °F or US names.
2. **Family recipe tree.** A recursive query finds the original and every remix (depth capped). The tree is a visible, keyboard-friendly section on each recipe page with the current version marked and each remix note shown. The what-changed page lines up details, ingredients (same, changed, added, removed) and method steps, and pairs reworded steps.

### Planned pricing and limits

- Free: everything social, with no caps.
- Family (planned): A$4.99 a month or A$39 a year, GST included. A private cookbook for up to 6 people, private recipes and remixes, a weekly meal plan, a merged shopping list and a print or PDF cookbook.
- `LIMITS_ENFORCED = false`: limits are shown (pricing table, profile card, remix dialog and family tree prompts) but not enforced during the free beta, and the UI says so. None of the Family features are built.
- No checkout buttons. The pricing call to action says "Payments aren't switched on yet" and links to `mailto:hello.campsitestudio@gmail.com`.

### Merge notes (owner's uncommitted redesign)

The redesign in the original checkout touches the same files as this branch. Expect conflicts in:

- `src/app/globals.css`: this branch remaps the `stone` and `emerald` scales to a warm palette and adds `tomato`. The redesign's "Social Table" tokens can replace these values, but check text contrast: white on `#E76F51` is 3.1:1 and on `#2A9D8F` 3.3:1, both below AA for normal text, so keep them as fills and use darker shades for text and buttons.
- `src/app/layout.tsx`: fonts (this branch uses Fraunces and DM Sans through next/font), the header and the mobile bar. Keep the Import link and the mobile-bar fix (mobile CSS in `@layer base`).
- `src/components/RecipeCard.tsx`: now a server component with an index-card cover and no photos inlined. The redesign's floating heart had no click handler; do not bring it back without one.
- `src/components/StarRating.tsx`: rewritten labels and `aria-pressed`; add the redesign's `readOnly` mode on top.
- `src/app/recipes/page.tsx`: small copy and search fixes; the redesign's Load More pagination should merge on top.
- `src/app/page.tsx`: fully replaced. Do not bring back "Live Now / 342 viewing", "Trending Chefs" with invented follower counts, or the emoji section icons.
- `src/app/loading.tsx`, `src/app/recipes/loading.tsx` and `src/app/recipes/[id]/loading.tsx` were removed: they delayed the largest paint and turned 404s into streamed 200s.

### Stories round (30 September 2026)

Filed and resolved as GitHub issues on `FishyDanny/Recipe-browser`, all on the local `quality-pass` branch (not pushed). The epic is #10.

| Issue | What changed | Commit |
| --- | --- | --- |
| #1 (bug, security) | Public and own profile pages sent the whole `user` row, including the email address, role and Stripe fields, to the browser. Both now use one explicit `select` (`src/lib/server/profile.ts`). | `ac81646` |
| #7 (bug) | Following set a toggle and a missing user was a 500; the profile's follow button was an empty stub. The API now takes the wanted state, is idempotent and returns the real count; the button works. | `0a6db32` |
| #2 (bug, security) | Stories were stored raw and cleaned only in the browser. sanitize-html now cleans them on create, edit and remix and again on render (server component `StoryHtml`); links keep http, https and mailto with `rel="noopener noreferrer nofollow"`, images keep https or raster data URLs. DOMPurify removed. | `dac51ff` |
| #3 (story) | "Your data" on the profile: JSON export of everything a cook added (no password hashes or tokens), and account deletion confirmed with the password (follows cleared first, remixes by others kept). Privacy page updated. | `383a208` |
| #4 (story, security) | Rate limits in Postgres (`rate_limit_bucket`, one atomic upsert), per user or client IP, 429 with `Retry-After`, in-memory fallback. Better Auth's sign-in limiter uses the database too (`rate_limit`). | `654f3eb` |
| #5 (story) | `/plan`: weekly meal plan and a shopping list filled from it, US recipes converted first, merged only on matching name, unit and measuring system, grouped by aisle. One gate (`canUseFamilyFeature`) respects `LIMITS_ENFORCED`; open to everyone in the beta. | `922cf7a` |
| #6 (bug) | Stripe webhook maps every subscription status, stores processed event ids, ignores older events and acknowledges unknown customers. Payments stay off. | `662f670` |
| #9 (story) | Cook Mode offers a timer for any time in a step; timers pause, resume, clear, run across steps and announce when done. | `30b0db0` |
| #8 (bug, security) | npm override moves `@prisma/config`'s `deepmerge-ts` to 8.0.2: `npm audit` is 0 vulnerabilities, no Prisma downgrade. | `71041e2` |
| (#3, #5) | Playwright journey: plan a dinner, fill the list, export, refuse a wrong password, delete the account. | `a78fabf` |

Three migrations were added in this round (`20260930010000`, `20260930020000` and `20260930030000`); they are additive (new tables and nullable columns).

**Merge notes for the owner's redesign.** Besides the files listed above, this round touched `src/components/UserMenu.tsx` (a "Meal plan and shopping" link), `src/app/profile/page.tsx` (explicit profile select, "Your data" section), `src/components/ProfileHeader.tsx` (working follow button), `src/app/recipes/[id]/page.tsx` (`StoryHtml` replaces the removed `SafeHTML`) and `src/app/pricing/page.tsx` (which Family features are built).

### Free early access (1 October 2026)

No billing is set up, so RecipeBrowser now says it is a free early access build. `/pricing` is an early access page (no prices, plan tiers or register-interest link; the footer calls it "Early access"). `EARLY_ACCESS = true` in `src/lib/plans.ts` switches off every payment-only limit and the Family plan price was removed from the code; the planned figures above are history, not current copy. The profile's Family plan card became a meal plan card, and the "planned Family plan" prompts on remixes and family trees are gone. Stripe code is unchanged and still returns 503.

### Redesign port (4 October 2026)

On branch `redesign-port` (from `quality-pass`), porting the kept parts of `redesign-wip` (`aa585d0`).

- **Ported:** the Social Table palette as theme tokens (stone runs from warm paper to ink, emerald is sage, terra and sage stay fills), DM Sans with DM Serif Display, the floating pill nav (Import kept), the card layout (4:3 cover, serif title, sage difficulty eyebrow), `StarRating`'s `readOnly` mode, Load More on `/recipes` (12 a page, cumulative, capped at 20 pages), the `Loader2` spinner and the two `.gitignore` lines.
- **Dropped:** the "Live Now / 342 viewing" banner, "Trending Chefs" with invented counts, emoji section icons, the floating heart with no handler, the summed likes-plus-favourites count, and the redesign's hero copy (the quality-pass home page stays). `mockup.html` stays on `redesign-wip`.
- **Fixed on the way:** tag chips changed the URL but not the list (a shallow nuqs update); trending loaded the full author row and missed comment counts; the 768 px header cut off Log in and Sign up.
- **Contrast:** `node scripts/check-contrast.mjs` checks 65 text pairings from the tokens; all pass AA.
- **Build cache:** a Turbopack build cache from before the palette change produced the old CSS on a new build (reproduced twice; a build without `.next/cache/turbopack` was correct). If a deploy shows the old palette, redeploy without the build cache.
- **Not changed:** `public/screenshots/family-tree.png` on the home page still shows the old palette.

## What's left

In priority order.

1. **Deploy this branch** so the live demo matches the video and README. Owner-only. Migrate first, in this order: back up the database; `prisma migrate resolve --applied` for the first three migrations; `prisma migrate deploy` (five migrations, three of them from the stories round, all additive); confirm `prisma migrate diff --exit-code` returns 0; then deploy the code (Better Auth 1.7 will not start without the new `account` columns). See `docs/production.md`.
2. **Email.** Set `RESEND_API_KEY` and an `EMAIL_FROM` on a verified domain, then `REQUIRE_EMAIL_VERIFICATION=true`. Until then password reset emails are not sent at all. Cooks who cannot sign in can only delete their account by emailing.
3. **Photos are still data URLs in Postgres**, shrunk and capped (1600 px, about 1.1 MB). Moving them to object storage needs a provider and credentials (owner decision). A local-disk driver was not built: it would not survive serverless deploys, so it would only add code to replace later.
4. **Family plan, the rest.** The meal plan and shopping list are built (#5). Private family cookbooks and the print or PDF cookbook are not.
5. **Stripe**: the webhook state handling is done and tested (#6). Before switching payments on, the owner needs to create the Family prices in Stripe, set the price ids and webhook secret, and run a real test-mode subscription through the Stripe CLI.
6. **Privacy follow-ups.** Account deletion removes database rows straight away; Sentry error reports and database backups follow their own retention, which the privacy page should state once the hosting and Sentry plans are chosen (owner).
7. **Conversion and aisle coverage**: the density table and name list cover common baking and dinner staples; unknown dry goods in US cups fall back to millilitres. Aisle grouping is keyword rules; unusual ingredients land in "Other".
8. **Rate limiting behind other proxies.** Anonymous requests are counted by the last `x-forwarded-for` entry, which is right on Vercel and behind one appending proxy. Behind several proxy hops, set the header at the edge or key on a platform header.
9. `next start` warns because `output: 'standalone'` is set (the Dockerfile needs it). The Docker image build was not run.
10. Minor: the `/share` and `/signup` routes and the profile's XP levels were left as they were.

## Verification

### Redesign port (4 October 2026)

Windows, Node 24, Postgres 16 in Docker (`rb-port-db`, port 5533, removed afterwards) with the seed plus 24 copied recipes so Load More has three pages. Before is `quality-pass` (`d20addf`), after is `redesign-port`, both `next build` + `next start`.

| Check | Result |
| --- | --- |
| `npx jest` | 32 suites, 269 tests passed (new: pagination, StarRating, two RecipeCard cases) |
| `npx tsc --noEmit` | 0 errors, no explicit `any` |
| `npm run lint` | 0 errors, 0 warnings |
| `npm run build` | Passes |
| E2E | 14 passed against a scratch database |
| Load More | 12, then 24 (`?page=2`), then 36 with the button gone; scroll position kept; `?page=999999` stops at the cap, `?page=abc` is page 1; a tag chip resets the page and refreshes the list |
| axe-core (WCAG 2.0, 2.1, 2.2 A and AA) | 11 pages at 1440 and 375: 0 violations except one already on `quality-pass`: the what-changed ingredient table's scroll box is not focusable at 375 (`scrollable-region-focusable`) |
| Browser | 0 console errors, no horizontal overflow at 375 |

### Stories round (30 September 2026)

Windows, Node 24, Postgres 16 in Docker (`rb-stories-db`, port 5532, removed afterwards), app on port 5500 with `next build` + `next start`, E2E on 5501 against a separate `rb_e2e_stories` database.

| Check | Result |
| --- | --- |
| `npx jest` | 29 suites, 249 tests passed (was 14 suites, 98 tests) |
| `npx tsc --noEmit` | 0 errors, no explicit `any` |
| `npm run lint` | 0 errors, 0 warnings |
| `npm run build` | Passes with no Stripe key |
| `npm audit` | 0 vulnerabilities (was 3 high) |
| Migrations | `migrate deploy` on an empty database, then `migrate diff --exit-code`: "No difference detected" |
| E2E | 14 passed (the 13 existing tests plus the new plan, export and delete journey) |
| Browser | Playwright at 1440x900 and 375x812 on home, a recipe, `/plan`, profile, pricing and privacy: 0 console errors, no horizontal overflow. Each story's own screens were also checked when it was closed (see the issue comments) |
| Payments | `POST /api/stripe/webhook` on the production build answers 503 "Payments aren't switched on yet" |

### Quality pass (29 September 2026)

Windows, Node 24, Postgres 16 in Docker (`rbquality-db`, port 5532), app on port 5500, E2E on 5501 with a fresh database per run. All against `next build` + `next start` unless noted.

| Check | Command | Result |
| --- | --- | --- |
| Unit tests | `npx jest` | 14 suites, 98 tests passed, 0 skipped |
| Type check | `npx tsc --noEmit` | 0 errors, no explicit `any` |
| Lint | `npm run lint` | 0 errors, 0 warnings |
| Build | `npm run build` with no Stripe key | Passes |
| Migrations | fresh database, `prisma migrate deploy`, then `prisma migrate diff --from-url <db> --to-schema-datamodel prisma/schema.prisma --exit-code` | "No difference detected", exit 0. Also replayed the history over a baseline database holding a legacy recipe and a 1 to 10 rating: slug backfilled (`nan-s-lamb-shanks-123456`), rating 8 became 4 |
| E2E | repo Playwright config with `E2E_PORT=5501`, a fresh `rb_e2e_*` database, migrate deploy and seed | 13 passed on the final build (the earlier 12 passed twice in a row) |
| Seed login | `sam@example.com` through `/api/auth/sign-in/email` | 200 |
| npm audit | `npm audit` | 3 high (was 40, including 2 critical) |
| Browser click-through | Playwright script at 1440x900 and 375x812: home, explore, US recipe, Aussie view, pricing, family tree, what changed, share dialog, create form, profile, then home, recipe and Cook Mode on mobile | 0 console errors (the deliberate `/admin` 404 excluded). No horizontal overflow at 375 on the 7 pages checked; desktop logo absent from the mobile bar |
| axe-core (WCAG 2.0, 2.1 and 2.2 A and AA tags) | same script, 13 screens | 0 violations on every screen |
| Lighthouse 12 | kit `lh.mjs`, 3 runs per preset, medians, on the final build | below; summary in `docs/lighthouse/lighthouse-summary.json` |

Lighthouse medians (performance / accessibility / best practices / SEO):

| Page | Mobile | Desktop |
| --- | --- | --- |
| `/` | 93 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| `/recipes/buttermilk-pancakes` | 94 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| `/pricing` | 95 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |

Screenshots from the production build: `docs/screenshots/01-home-desktop.png` to `10-cook-mode-mobile.png`.

**Demo video:** 76.9 s, 1920x1080, fictional seed data, signed in off camera. It searches for a US recipe, cooks it the Aussie way, scales 4 to 8 servings, uses Cook Mode (ticks ingredients, steps through), remixes Nan's lamb shanks with a note, edits and saves it, shows Sam's version in the family tree, then what changed. Files are in the lead's scratchpad under `videos/recipebrowser/`: `recipebrowser-demo.mp4` (3.8 MB, H.264), `recipebrowser-demo.webm` (3.8 MB, VP9), `recipebrowser-demo-poster.jpg` and `recipebrowser-demo.vtt`. Driver: `scripts/demo/record-demo.mjs`. The contact sheet and poster were checked: no secrets, logins, real people or error states.

**Not verified:** the Docker image build, email delivery (no Resend key), Stripe (off by design) and the live Vercel site.

