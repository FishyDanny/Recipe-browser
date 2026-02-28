# Project Master Task List

This document aggregates all user stories, backlog items, and competitive analysis features into a single actionable plan.

## Phase 0: Launch Readiness (Critical)

### Infrastructure & Deployment

- [x] **[INF-01] Dockerization**
  - [x] Create multi-stage `Dockerfile` for Next.js standalone build.
  - [x] Create `.dockerignore` to exclude `node_modules`, `.git`, etc.
  - [x] **AC**: `docker build` succeeds and image runs on local port.
  - **NOTE**: Verified - Dockerfile and .dockerignore exist and are properly implemented.

- [x] **[INF-02] SQLite Production Strategy**
  - [x] Research/Implement backup strategy (e.g., Litestream/LiteFS or S3 cron job).
  - [x] Ensure DB file persistence in Docker (volume mount).
  - [x] **AC**: DB survives container restart; Backups are automated.
  - **NOTE**: Verified - `docker-compose.yml` persists SQLite in `prisma-data` and a `sqlite-backup` sidecar performs automated periodic backups to `prisma-backups`.

- [x] **[INF-03] Environment Configuration**
  - [x] Create `.env.example` template with dummy values.
  - [x] Document all required env vars in `README.md`.
  - [x] **AC**: New developer can setup project using only `.env.example`.
  - **NOTE**: Verified - .env.example exists with required vars, documented in README.

### Security & Stability

- [x] **[SEC-01] Middleware Protection**
  - [x] Create `src/middleware.ts`.
  - [x] Implement route matcher for protected paths (e.g., `/recipes/create`, `/profile`).
  - [x] **AC**: Unauthenticated user accessing `/profile` is redirected to `/login`.
  - **NOTE**: Verified - middleware.ts exists with route protection for /recipes/create and /profile.

- [x] **[SEC-02] Secure ID Generation**
  - [x] Replace `Math.random()` in `RecipeService` with `nanoid` (alphanumeric, 8 chars).
  - [x] **AC**: Import codes are collision-resistant and URL-safe.
  - **NOTE**: Verified - nanoid is imported and used in RecipeService for 8-char import codes.

- [x] **[SEC-03] Error Tracking**
  - [x] Integrate Sentry (or similar) for error logging.
  - [x] **AC**: Uncaught exceptions in production are logged to dashboard.
  - **NOTE**: Verified - @sentry/nextjs integrated with client/server/edge configs.

## Phase 1: Foundation & Utility (High Priority)

### Core Recipe Experience

- [x] **[RB-01] Import via Short Code**
  - [x] Implement alphanumeric code generation (NanoID, 8 chars) on recipe creation.
  - [x] Create API endpoint `GET /api/import/{code}` to resolve ID.
  - [x] Create UI input for 8-char code in Navbar or Home.
  - [x] **AC**: User enters code -> Redirects to correct recipe page.
  - **NOTE**: Verified - API endpoint, nanoid generation, and /import UI page all exist.

- [x] **[RB-02] QR Code Sharing**
  - [x] Add "Share" button to Recipe Detail page.
  - [x] Implement `html5-qrcode` or `qrcode.react` to render code dynamically.
  - [x] Add "Download Image" functionality for printing menus.
  - [x] **AC**: QR Code scans successfully to the correct mobile URL.
  - **NOTE**: Verified - Share button with QRCodeCanvas, download functionality exists.

- [x] **[RB-03] Recipe FAQs**
  - [x] Update Prisma Schema: Add `faqs` field (JSON type) to `Recipe`.
  - [x] Update Recipe Form: Add dynamic input list for Question/Answer pairs.
  - [x] Update Recipe View: Render FAQs in a collapsible accordion component.
  - [x] **AC**: Authors can add multiple Q&As; Readers can toggle visibility.
  - **NOTE**: Verified - Schema, FAQEditor, FAQViewer components all exist.

- [x] **[RB-04] Ingredient Scaling**
  - [x] Parse ingredient strings to separate Quantity, Unit, and Name.
  - [x] Add "Servings" selector (e.g., -, +, or specific number) to Recipe View.
  - [x] Implement frontend logic to multiply quantities dynamically.
  - [x] **AC**: Changing servings from 4 to 8 doubles all numeric quantities immediately.
  - **NOTE**: Verified - scaling logic is available in both Recipe View and Cook Mode via servings controls.

- [x] **[RB-05] "Surprise Me" Randomizer**
  - [x] Create API endpoint `GET /api/recipes/random`.
  - [x] Add "Surprise Me" button to global navigation or 404 page.
  - [x] **AC**: Clicking button redirects user to a valid, random recipe ID.
  - **NOTE**: Verified - API endpoint and button on /recipes page exist.

### Advanced Cook Mode

- [x] **[RB-09] Cook Mode: Wake Lock**
  - [x] Implement [Screen Wake Lock API](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API).
  - [x] Add toggle switch "Keep Screen On" in Cook Mode view.
  - [x] **AC**: Phone screen does not dim while toggle is active.
  - **NOTE**: Verified - Cook Mode now exposes a user-controlled "Keep Screen On" toggle and manages Wake Lock lifecycle accordingly.

- [ ] **[New] Interactive Timers (Paprika Feature)**
  - [ ] Create regex utility to detect time strings (e.g., "20 mins", "1 hour") in instructions.
  - [ ] Convert detected strings into clickable buttons.
  - [ ] Build floating "Timer" component that persists across steps.
  - [ ] **AC**: Clicking "30 mins" in text starts a countdown; plays sound when finished.

- [ ] **[RB-08] Smart Import (Scraper)**
  - [ ] Build/Integrate a scraping service (or use Cheerio) to parse structured data (LD+JSON) from external URLs.
  - [ ] Map external fields (image, ingredients, instructions) to internal schema.
  - [ ] **AC**: Pasting an AllRecipes URL populates the "Create Recipe" form automatically.

### Safety & Moderation

- [ ] **[RB-15] Content Moderation System**
  - [ ] **Text Filter**: Integrate `bad-words` or similar library to block slurs/profanity in Title, Description, and Comments.
  - [ ] **Image Filter**: Integrate an AI image moderation service (e.g., AWS Rekognition or open-source NSFW.js model) to flag/block explicit uploads.
  - [ ] **Link Sanitizer**: Validate all external URLs to prevent malicious redirects/XSS.
  - [ ] **AC**: Recipes with blocked words are rejected; Explicit images are not uploaded.

---

## Phase 2: Social & Visuals (Engagement)

### Visual Richness

- [ ] **[New] Step-by-Step Photos (RecipeTin Eats Feature)**
  - [ ] Update Prisma Schema: Allow images per instruction step.
  - [ ] Update Recipe Form: Add image upload dropzone next to each instruction step.
  - [ ] **AC**: Users can upload a photo for "Step 3: Folding the dough".

- [ ] **[New] "I Made It" Photo Reviews (AllRecipes Feature)**
  - [ ] Update `Comment` model to support image attachments.
  - [ ] Create UI for uploading photos when leaving a review.
  - [ ] **AC**: Comments section displays user-generated photos alongside text.

### Community Interaction

- [ ] **[RB-10] Remix / Fork System**
  - [ ] Add "Remix" button to existing recipes.
  - [ ] Create "Fork" logic: specific recipe duplicates data to new owner, maintains `parentRecipeId` reference.
  - [ ] **AC**: User B can edit a copy of User A's recipe; User A sees "Remixed by User B".

- [ ] **[RB-14] Enhanced Discovery & Sorting**
  - [ ] **Homepage**: "Community Favourites" -> Top 5 by weekly likes (falling back to total).
  - [ ] **Explore**: Add "Popular" filter with dropdown (Day, Week, Month, All Time).
  - [ ] **Explore**: "Saved" tab -> Sort by saved date desc.
  - [ ] **AC**: Homepage shows trending content; Explore page allows granular filtering.

---

## Phase 3: Intelligence & Search

- [ ] **[RB-11] Pantry Search**
  - [ ] Create UI for users to input list of available ingredients.
  - [ ] Implement search logic to find recipes containing matching keywords.
  - [ ] Sort results by "match percentage" (e.g., "You have 80% of ingredients").
  - [ ] **AC**: Searching "chicken, rice, broccoli" returns relevant stir-fry recipes.

- [ ] **[RB-06] Meal Plan Optimizer (AI)**
  - [ ] Design Prompt Engineering for meal planning (DeepSeek/OpenAI).
  - [ ] Create "Preferences" form (Budget, Calories, Diet).
  - [ ] Build logic to select 7 days of recipes satisfying constraints.
  - [ ] **AC**: System outputs a valid 7-day schedule + aggregated grocery list.

---

## Phase 4: Monetization

- [ ] **[RB-07] Pro Tier Infrastructure**
  - [ ] Integrate Stripe or LemonSqueezy.
  - [ ] Create `Subscription` model in Prisma.
  - [ ] Implement "Gatekeeper" component to lock features (AI Planner, Unlimited Imports).
  - [ ] **AC**: Non-paying users seeing "Upgrade to Pro" when accessing AI features.

---

## Phase 5: Native Expansion (Ubiquity)

- [ ] **[RB-12] Mobile Native Wrappers (Capacitor)**
  - [ ] Initialize Capacitor in Next.js project.
  - [ ] Configure Android Studio project (Gradle, Permissions).
  - [ ] Configure Xcode project (Info.plist, Signing).
  - [ ] Implement native-only features (Haptic feedback, Deep linking schemes).
  - [ ] **AC**: App installs on physical Android/iOS device and launches successfully.

- [ ] **[RB-13] Desktop Standalone (Tauri)**
  - [ ] Initialize Tauri (Rust-based) wrapper for lightweight executable.
  - [ ] Configure GitHub Actions to build .exe and .dmg installers.
  - [ ] Implement global system tray icon for quick recipe search.
  - [ ] **AC**: User can launch "RecipeBrowser.exe" independent of Chrome/Edge.
