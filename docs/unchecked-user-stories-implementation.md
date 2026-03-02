# Unchecked User Stories: Implementation Specification

This document defines implementation proposals for every unchecked story in `docs/TASKS.md`, aligned to the Gemini service-layer architecture.

## Cross-Cutting Standards

- UI stack: Next.js App Router + Tailwind v4.
- Validation: Zod schemas in `src/schemas`.
- Business logic: service layer only (`src/services`).
- Controller behavior:
  - Web mutations in `src/actions`.
  - API responses in `src/app/api`.
- Type safety:
  - Strict interfaces/types.
  - No `any`.
- Storage:
  - Binary media in object storage.
  - PostgreSQL stores metadata and relational links.
- Security:
  - Auth and ownership checks in service methods.
  - Rate limiting for expensive features.
- Performance:
  - Paginated APIs by default.
  - Query indexes for all new filter/sort paths.

## [New] Interactive Timers (Paprika Feature)

- UI elements:
  - Instruction text renders detected durations as inline timer chips.
  - Floating timer dock shows active timers, remaining time, pause/resume.
  - Completion toast with audible alert and vibration (where supported).
- Accessibility:
  - Timer chips are keyboard-focusable buttons.
  - Live region announces timer start/completion.
  - Sound can be muted; visual completion state is always shown.
- Database tables:
  - No required persistence for MVP.
  - Optional: `UserTimerPreference` (`soundEnabled`, `defaultVolume`).
- Functionality:
  - Duration parser handles `sec`, `min`, `hour`, mixed formats (`1h 30m`).
  - Multiple concurrent timers.
  - Timers survive route changes within session using client store.
- Speed:
  - Parsing performed once per instruction render, memoized.
  - Timer updates batched with `requestAnimationFrame` or 1s interval.
- Security:
  - No user HTML execution in timer text rendering.
  - Alert assets loaded from trusted static bundle only.
- Code quality and correctness:
  - Pure parser utility with unit tests for edge cases.
  - Timer state modeled with discriminated unions.
- Implementation:
  - Add `src/lib/timerParser.ts`.
  - Add `src/components/InstructionTimers.tsx` and `TimerDock.tsx`.
  - Add tests for parser and timer lifecycle.

## [RB-08] Smart Import (Scraper)

- UI elements:
  - URL input on create page with "Import from URL" CTA.
  - Preview panel showing extracted title/image/ingredients/instructions.
  - Field-level override controls before save.
- Accessibility:
  - Input labels and errors tied via `aria-describedby`.
  - Extraction progress uses polite live region.
  - Preview uses semantic headings and list markup.
- Database tables:
  - `ImportJob` (`id`, `userId`, `sourceUrl`, `status`, `error`, timestamps).
  - Optional `ImportSourceStat` for observability and anti-abuse.
- Functionality:
  - Fetch page HTML server-side.
  - Prefer JSON-LD Recipe schema; fallback to OpenGraph + heuristic parsing.
  - Normalize units and instruction step shape to internal schema.
- Speed:
  - Timeouts and max HTML size cap.
  - Cache successful extraction by canonical URL hash.
- Security:
  - SSRF protection:
    - deny private IP ranges/localhost.
    - only `http/https`.
  - Strip scripts and unsafe markup from extracted content.
- Code quality and correctness:
  - Parser pipeline split into independent pure transforms.
  - Strong typed DTOs between parser and recipe service.
- Implementation:
  - `src/services/import-service.ts`.
  - `src/schemas/import.ts`.
  - `POST /api/import/url` endpoint + create-page UI integration.

## [RB-15] Content Moderation System

- UI elements:
  - Inline validation messages for blocked text.
  - Upload states for image moderation with pending/blocked indicator.
  - Admin moderation queue view for flagged content.
- Accessibility:
  - Error summaries and field errors linked to inputs.
  - Moderation status badges use icon + text (not color-only).
- Database tables:
  - `ModerationEvent` (`entityType`, `entityId`, `status`, `reason`, `source`).
  - `ModerationAppeal` (`eventId`, `userId`, `message`, `status`).
  - Add booleans on content entities (`isBlocked`, `isFlagged`) where needed.
- Functionality:
  - Text filter on recipe title/description/comments.
  - Image moderation on upload before publish.
  - URL sanitizer for user-entered external links.
- Speed:
  - Moderation checks run async where possible with optimistic pending state.
  - Batch moderation requests for multi-image uploads.
- Security:
  - Denylist plus contextual allowlist strategy.
  - Signed upload URLs and MIME sniff validation.
  - Moderation decisions logged for auditability.
- Code quality and correctness:
  - Unified moderation service interface with provider adapters.
  - Deterministic fallback behavior if provider is unavailable.
- Implementation:
  - `src/services/moderation-service.ts`.
  - Hooks in recipe/comment creation services.
  - Admin API routes for moderation queue actions.

## [New] Step-by-Step Photos (RecipeTin Eats Feature)

- UI elements:
  - Per-step image uploader in recipe creation/edit flow.
  - Step card preview with drag reorder and image replacement.
- Accessibility:
  - File input labels per step.
  - Reorder controls keyboard-operable.
  - Alt-text input optional but recommended.
- Database tables:
  - Normalize instructions into `RecipeStep`:
    - `id`, `recipeId`, `position`, `text`, `imageUrl`, `altText`.
- Functionality:
  - Step-level uploads with compression pipeline.
  - Persist ordered steps.
  - Render images in recipe and cook mode.
- Speed:
  - Client-side image compression before upload.
  - Lazy-load step images below fold.
- Security:
  - Validate file MIME, size, and extension.
  - Store media in private bucket with controlled URL signing.
- Code quality and correctness:
  - Migrate from JSON string instructions to typed step records.
  - Backward-compatible migration path for existing recipes.
- Implementation:
  - Prisma migration for `RecipeStep`.
  - Update create/edit services and schemas.
  - Update read service to return typed steps.

## [New] "I Made It" Photo Reviews (AllRecipes Feature)

- UI elements:
  - Comment form supports multiple image uploads.
  - Review card gallery with lightbox view.
- Accessibility:
  - Upload controls labeled and grouped.
  - Lightbox supports escape key and focus trap.
- Database tables:
  - `CommentPhoto` (`id`, `commentId`, `url`, `altText`, `createdAt`).
- Functionality:
  - Attach up to N images per comment.
  - Server-side link to comment owner.
  - Moderation integration from RB-15.
- Speed:
  - Thumbnail generation and responsive image sizes.
  - Paginated comments with media prefetch on viewport.
- Security:
  - Signed upload flow.
  - Enforce per-user upload quotas.
- Code quality and correctness:
  - Transactional comment + photo create flow.
  - Clear rollback behavior on partial upload failure.
- Implementation:
  - Prisma migration for `CommentPhoto`.
  - Update comment schema/service/API/controller/UI.

## [RB-10] Remix / Fork System

- UI elements:
  - "Remix" CTA on recipe detail.
  - Lineage panel showing parent and descendants.
  - Author analytics card: "Remixed by X users".
- Accessibility:
  - Remix action has confirmation dialog and clear destination.
  - Lineage graph has textual fallback list.
- Database tables:
  - Existing `parentRecipeId` can remain.
  - Add `RemixEvent` (`parentRecipeId`, `childRecipeId`, `userId`, timestamps) for analytics.
- Functionality:
  - Clone recipe into new owner workspace.
  - Maintain immutable parent linkage.
  - Notify source author.
- Speed:
  - Clone only required fields, lazy-copy heavy media metadata.
  - Index `parentRecipeId`.
- Security:
  - Permission checks for private recipes.
  - Prevent remix loops and self-referential chains.
- Code quality and correctness:
  - Idempotent remix service with ownership assertions.
  - Unit tests for parent/child invariants.
- Implementation:
  - Extend `RecipeService.remixRecipe`.
  - Add lineage query service and UI components.

## [RB-14] Enhanced Discovery & Sorting

- UI elements:
  - Homepage module "Community Favorites" with timeframe indicator.
  - Explore sort dropdown: Day/Week/Month/All Time.
  - Saved tab sorted by save timestamp.
- Accessibility:
  - Sort dropdown is native/select or combobox with keyboard support.
  - Result updates announced via live region.
- Database tables:
  - Ensure `Favorite.createdAt` is preserved and indexed.
  - Add composite indexes for `Like(recipeId, createdAt)`.
- Functionality:
  - Trending by weighted likes in selected window.
  - Fallback to all-time likes when window has sparse data.
  - Saved recipes sorted by most recently saved.
- Speed:
  - Pre-aggregated query with typed SQL for trending.
  - Cache top lists with short TTL and cache tags for invalidation.
- Security:
  - Filter out blocked/private recipes.
  - Limit expensive query ranges.
- Code quality and correctness:
  - Single discovery service used by homepage + explore.
  - Snapshot tests for sorting behavior.
- Implementation:
  - `src/services/discovery-service.ts`.
  - Update `/recipes` and homepage controllers.

## [RB-11] Pantry Search

- UI elements:
  - Ingredient token input with autocomplete.
  - Match percentage badges on recipe cards.
  - Missing ingredient summary per result.
- Accessibility:
  - Token input keyboard controls and remove buttons.
  - Results list supports heading + list semantics.
- Database tables:
  - Optional persistence:
    - `PantryItem` (`userId`, `name`, `normalizedName`, `quantity`, `unit`).
  - Index recipe ingredient lookup path.
- Functionality:
  - Normalize ingredient names and synonyms.
  - Compute match score:
    - matched ingredients / total required.
  - Sort by score then popularity.
- Speed:
  - Use normalized ingredient map cache.
  - Avoid full table scans with indexed pre-tokenized terms.
- Security:
  - Input normalization and length caps.
  - Rate limit search endpoint.
- Code quality and correctness:
  - Deterministic scorer with unit tests.
  - No hidden client-side ranking divergence.
- Implementation:
  - `src/services/pantry-search-service.ts`.
  - `GET /api/recipes/pantry-search`.
  - Search UI in explore page.

## [RB-06] Meal Plan Optimizer (AI)

- UI elements:
  - Preferences form: budget, calories, diet, allergies, cooking time.
  - Week planner grid with swap/regenerate actions.
  - Generated grocery list export panel.
- Accessibility:
  - Fieldsets and legends for grouped preferences.
  - Planner grid readable in list mode on small screens.
- Database tables:
  - `MealPlan` (`id`, `userId`, `weekStart`, `constraintsJson`, `status`).
  - `MealPlanDay` (`mealPlanId`, `dayOfWeek`, `recipeId`, `mealType`).
  - `MealPlanGroceryItem` (aggregated list rows).
- Functionality:
  - Candidate recipe retrieval by constraints.
  - AI/heuristic optimizer chooses balanced week.
  - Persist plan and generated grocery list.
- Speed:
  - Two-stage planning:
    - deterministic filter first.
    - LLM only for ranking/refinement.
  - Cache prompt templates and normalized recipe metadata.
- Security:
  - Prompt injection defenses on recipe text.
  - Cost controls: quotas, retries, timeout fallback.
- Code quality and correctness:
  - Provider-agnostic AI client adapter.
  - Deterministic fallback planner if AI unavailable.
- Implementation:
  - `src/services/meal-plan-service.ts`.
  - `src/services/ai/meal-plan-provider.ts`.
  - Actions/API for create/update/view plans.

## [RB-07] Pro Tier Infrastructure

- UI elements:
  - Pricing page with plan comparison.
  - Upgrade CTAs at gated feature entry points.
  - Billing portal entry in profile settings.
- Accessibility:
  - Pricing cards keyboard-navigable.
  - Clear text for locked state and available alternatives.
- Database tables:
  - `Subscription` (`userId`, `provider`, `status`, `plan`, `periodEnd`).
  - `Entitlement` (`userId`, `key`, `active`, `expiresAt`).
  - `BillingEvent` for webhook audit.
- Functionality:
  - Checkout session creation.
  - Webhook-driven subscription state sync.
  - Feature gate checks in service layer.
- Speed:
  - In-memory/session cache for entitlements.
  - Webhook idempotency keys to avoid duplicate work.
- Security:
  - Verify webhook signatures.
  - Never trust client-side plan claims.
- Code quality and correctness:
  - Central entitlement service used by all gated features.
  - Comprehensive webhook contract tests.
- Implementation:
  - `src/services/subscription-service.ts`.
  - Billing API routes + webhooks.
  - Gatekeeper utility for actions/APIs/UI.

## [RB-12] Mobile Native Wrappers (Capacitor)

- UI elements:
  - Mobile-specific entry shell with bottom nav and larger tap targets.
  - Offline banner and sync status panel.
- Accessibility:
  - Native dynamic type scaling support.
  - Respect platform reduced motion settings.
- Database tables:
  - Optional offline sync metadata:
    - `SyncCursor` per user/device.
- Functionality:
  - Capacitor shell for iOS/Android.
  - Deep linking to recipe/import routes.
  - Native haptics and push-notification hooks.
- Speed:
  - Route-level code splitting and image caching.
  - Prefetch critical recipe payloads for offline mode.
- Security:
  - Secure storage for auth tokens.
  - Certificate pinning and app transport security policies.
- Code quality and correctness:
  - Keep web/service layers shared; isolate native adapters.
  - Device E2E tests for deep links and offline behavior.
- Implementation:
  - Initialize Capacitor project.
  - Add platform-specific bridge services in `src/lib/native`.
  - CI pipeline for Android/iOS builds.

## [RB-13] Desktop Standalone (Tauri)

- UI elements:
  - Desktop shell with optional quick-search command palette.
  - Tray menu actions: open app, random recipe, quick import.
- Accessibility:
  - Keyboard-first shortcuts for power workflows.
  - High contrast mode support.
- Database tables:
  - No required schema changes.
  - Optional `DesktopPreference` for shortcut/tray configuration.
- Functionality:
  - Tauri wrapper around web app.
  - Local notifications and tray integration.
  - Deep links from `recipebrowser://` scheme.
- Speed:
  - Lightweight Tauri bundle with lazy-loaded web assets.
  - Startup hydration optimization for desktop shell.
- Security:
  - Restrictive Tauri allowlist/capabilities.
  - Signed binaries and release checksum validation.
- Code quality and correctness:
  - Keep desktop bridge isolated from core app logic.
  - Cross-platform smoke tests in CI.
- Implementation:
  - Initialize Tauri app in `desktop/`.
  - Add GitHub Actions build matrix for Windows/macOS.
  - Implement tray and protocol handlers.
