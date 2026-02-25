# Project Proposal: RecipeBrowser

## Background

### Problem Definition

The modern home cooking experience is fragmented and friction-heavy. Users face three core challenges:

1.  **Recipe Fragmentation**: Recipes are scattered across bookmarks, screenshots, Notes apps, and physical books, leading to a "digital clutter" crisis where 64% of home cooks report difficulty finding previously saved recipes.
2.  **The SEO Wall**: Commercial recipe sites prioritize search engine ranking over user experience, burying actual instructions under thousands of words of irrelevant "life stories," ads, and pop-ups.
3.  **Friction in Sharing**: Sharing a recipe usually involves sending a link (which might hit a paywall or rot) or a screenshot (which is unsearchable). There is no standardized "handoff" protocol for transferring a recipe from one cook's library to another's instantly.

**Proposed Solution**: **RecipeBrowser** is an "organic," social-first platform designed to strip away the noise. It treats recipes as atomic, shareable units of data, not ad vehicles. By leveraging alphanumeric "Import Codes" and QR technology, it bridges the physical-digital gap, allowing users to "beam" recipes to each other instantly.

### Existing Systems

| System                        | Problem Solved                       | Strengths                                                   | Weaknesses/Limitations                                                                                             |
| :---------------------------- | :----------------------------------- | :---------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------- |
| **Paprika**                   | Recipe digitization & meal planning. | Excellent parsing; offline-first; grocery list integration. | **Paid silo**. Syncing requires an account; sharing forces the recipient to have the app or receive a static file. |
| **AllRecipes / Food Network** | Content discovery & mass database.   | Massive library; user reviews; video content.               | **Ad-heavy UX**. Aggressive monetization makes cooking difficult; "SEO bloat" delays access to instructions.       |
| **Pinterest**                 | Visual discovery & bookmarking.      | Highly visual; great for inspiration/mood boarding.         | **Link Rot**. Often links to dead blogs or spam sites; no consistent data structure for cooking mode.              |

---

## User Stories

| ID        | User Story                                                                                                                                                | Acceptance Criteria                                                                                         | Points |
| :-------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------- | :----- |
| **RB-01** | As a home cook, I want to **import a recipe using a short 8-character code** so that I don't have to type out a long URL or search for it.                | 1. User enters 8-char code. <br> 2. System retrieves recipe. <br> 3. Redirects to recipe page.              | 3      |
| **RB-02** | As a dinner host, I want to **generate a QR code for my signature dish** and print it on a menu card, so my guests can save it instantly.                 | 1. "Share" button opens modal. <br> 2. QR code generated dynamically. <br> 3. QR is downloadable/printable. | 2      |
| **RB-03** | As a chef, I want to **add FAQs to my recipe** (e.g., 'Can I sub butter?') so I don't have to answer the same question repeatedly.                        | 1. Recipe form has FAQ section. <br> 2. View page displays collapsible FAQs.                                | 2      |
| **RB-04** | As a user, I want to **scale ingredients automatically** from 4 servings to 8, so I don't have to do mental math while cooking.                           | 1. User selects new serving size. <br> 2. Quantities update instantly.                                      | 5      |
| **RB-05** | As an indecisive cook, I want a **'Surprise Me' button** that instantly opens a random recipe from the community, helping me break out of my cooking rut. | 1. Button click fetches random ID. <br> 2. Redirects to valid recipe.                                       | 1      |
| **RB-06** | As a busy parent, I want a **Weekly Meal Plan optimized by AI** based on my budget and nutrition goals.                                                   | 1. Input form for constraints (budget, cals). <br> 2. AI generates plan. <br> 3. Plan saves to profile.     | 13     |
| **RB-07** | As a developer, I want to **monetize the app with a Pro Tier** so I can sustain the server costs.                                                         | 1. Payment gateway integration. <br> 2. Role-based feature locking.                                         | 8      |
| **RB-12** | As a commuter, I want a **native mobile app** (iOS/Android) so I can access recipes offline and use home screen widgets.                                  | 1. App available in Play Store/App Store. <br> 2. Works without internet.                                   | 13     |
| **RB-13** | As a power user, I want a **standalone Desktop App** so I can manage my database without a browser tab.                                                   | 1. Executable file (.exe/.dmg). <br> 2. Global hotkeys for quick search.                                    | 8      |

---

## Product Backlog

| Priority   | ID    | Item                                                                                                   | Estimate |
| :--------- | :---- | :----------------------------------------------------------------------------------------------------- | :------- |
| **High**   | RB-08 | **Smart Import**: One-click scraper to import recipes from URL (stripping ads/stories).                | 5        |
| **High**   | RB-09 | **Cook Mode V2**: Wake-lock support (prevent screen sleep) and voice command navigation ("Next step"). | 8        |
| **Medium** | RB-10 | **Social Graph**: "Remix" feature allowing users to fork a recipe and add their own twist.             | 5        |
| **Medium** | RB-11 | **Pantry Search**: Reverse-lookup recipes based on ingredients currently in the user's inventory.      | 8        |
| **Medium** | RB-06 | **Meal Plan Optimizer (AI Engine)**: Constraint-based solver for weekly plans.                         | 13       |
| **Low**    | RB-07 | **Monetization / Pro Tier**: Payment gateway (Stripe) for premium features.                            | 8        |
| **Low**    | RB-12 | **Native Mobile Apps**: Capacitor wrapper for iOS and Android stores.                                  | 13       |
| **Low**    | RB-13 | **Desktop App**: Tauri/Electron wrapper for Windows/MacOS.                                             | 8        |

---

## Technical Design

### System Architecture

The system follows the **"Gemini Protocol"**—a bleeding-edge, type-safe architecture focusing on component isolation.

```mermaid
graph TD
    subgraph Client ["Client Layer (Browser/PWA)"]
        Page["Page Components (View)"]
        Comp["UI Components (RecipeCard, etc.)"]
        Hook["Custom Hooks (Data/State)"]
    end

    subgraph Server ["Server Layer (Next.js App Router)"]
        subgraph Controller ["Controller Layer (Server Actions/API)"]
            AuthCtrl["Auth Controller"]
            RecipeCtrl["Recipe Controller"]
            ShareCtrl["Sharing Controller"]
        end

        subgraph Service ["Service Layer (Business Logic)"]
            Validation["Schema Validation (Zod)"]
            BizLogic["Core Business Logic"]
        end

        subgraph DAL ["Data Access Layer"]
            Prisma["Prisma ORM Client"]
        end
    end

    subgraph Storage ["Persistence Layer"]
        DB[(SQLite Database)]
        Img["Image Store (Base64/Cloud)"]
    end

    %% Flows
    Page -->|Interactivity| Comp
    Comp -->|State/Effects| Hook
    Hook -->|Fetch/Mutate| Controller

    Controller -->|DTO| Service
    Service -->|Validated Data| DAL
    DAL -->|SQL| DB

    %% Specific Data Flows
    AuthCtrl -.->|Verify Session| DB
    RecipeCtrl -->|Create/Update| Validation
```

### Interface Storyboarding

1.  **Landing**: "Organic" aesthetic. Emerald/Stone palette. Hero section features a "Daily Trending" recipe with a large, inviting food photo.
2.  **Creation Flow**:
    - _Step 1_: Title & Story (Rich Text Editor).
    - _Step 2_: Dynamic Ingredient List (Drag-and-drop reordering).
    - _Step 3_: Instructions & FAQs.
    - _Step 4_: Preview & Publish.
3.  **Sharing Flow**:
    - User clicks "Share".
    - Modal appears with **Large QR Code** (center) and **Import Code** (e.g., `K9X2-M4P1`) in monospace font.
    - "Copy Link" button as fallback.

---

## Design Justifications

### 1. Subproblem: Digital Recipe Clutter & Fragmentation

- **Proposed Solution**: A centralized, schema-agnostic import engine that standardizes recipes into a consistent format (JSON-based ingredients/instructions).
- **Alternatives Considered**:
  - _Local-only storage_: Good for privacy but prevents sharing.
  - _Link bookmarking_: Easy to build but suffers from link rot and inconsistent formatting.
- **Justification**: A centralized database with a standardized schema allows for powerful features like "Cook Mode," scaling, and uniform search, which purely linking to external sites cannot offer.

### 2. Subproblem: High-Friction Sharing in Social Settings

- **Proposed Solution**: **Alphanumeric Shortcodes** and **QR Codes**.
- **Alternatives Considered**:
  - _URL Sharing_: Cumbersome to type manually or transfer from phone to phone without messaging apps.
  - _AirDrop/Nearby Share_: Platform-dependent (iOS vs Android friction).
- **Justification**: Shortcodes (e.g., `#K9P2`) are "air-gapped" friendly. They can be spoken aloud across a dinner table or written on a chalkboard menu, requiring no digital handshake between devices.

### 3. Subproblem: Meal Planning Complexity (The "Knapsack Problem")

- **Proposed Solution**: An **AI Constraint Solver** (Planned).
- **Alternatives Considered**:
  - _Manual Drag-and-Drop_: High cognitive load for the user.
  - _Random Generation_: Often ignores budget or pantry constraints.
- **Justification**: Meal planning is mathematically a constraint satisfaction problem. Using a solver (AI or heuristic) automates the cognitive load of balancing budget vs. nutrition, offering a novel value proposition over simple calendar apps.

---

## Functionality Mapping

| Feature               | User Stories        | Implementation Detail                               | Justification                                                                             |
| :-------------------- | :------------------ | :-------------------------------------------------- | :---------------------------------------------------------------------------------------- |
| **Authentication**    | Implicit (Prereq)   | **Better Auth**: GitHub/Email adapters.             | Required for user-specific recipe libraries and social features.                          |
| **Recipe Management** | RB-01, RB-03, RB-08 | **Prisma**: `Recipe` model with JSON storage.       | Satisfies core CRUD needs; JSON allows flexible schema for ingredients/FAQs.              |
| **Visuals**           | RB-09 (Cook Mode)   | **React Easy Crop**: 16:9 Aspect Ratio enforcement. | Consistent visuals are critical for the "Organic" UI aesthetic.                           |
| **Sharing**           | RB-01, RB-02        | **QR/Hash**: `html5-qrcode` & nanoid.               | Directly addresses the "Friction in Sharing" problem defined in background.               |
| **Discovery**         | RB-05, RB-10, RB-11 | **Trending Alg**: Weighted sort.                    | "Surprise Me" (RB-05) and Pantry Search (RB-11) solve the "what to cook" paralysis.       |
| **Cook Mode**         | RB-04, RB-09        | **Nuqs** (URL State).                               | Scaling (RB-04) and Wake-lock (RB-09) transform the device into a dedicated kitchen tool. |
| **Intelligence**      | RB-06               | **Constraint Solver** (Planned).                    | High-value feature for Pro tier; solves complex optimization problems for users.          |
| **Monetization**      | RB-07               | **Payment Gateway** (Planned).                      | Essential for project sustainability and funding the AI/Storage costs.                    |
| **Native Apps**       | RB-12, RB-13        | **Capacitor / Tauri**.                              | Ensures "Ubiquity" goal - being available offline and on any device type.                 |

---

## Competitive Analysis & Feature Roadmap

Based on the goal of being "organic," "social-first," and "no-noise," we have identified high-value features to adapt from competitors.

### 1. From Paprika (The Utility Gold Standard)

_Paprika is loved because it works as a tool, not a content farm._

- **Smart Grocery List (Aggregation)**:
  - **The Feature**: Combines overlapping ingredients (e.g., "1 onion" + "2 onions" = "3 onions").
  - **Our Twist**: Add a "Pantry Check" step before adding to the list.
- **Timer Detection**:
  - **The Feature**: Detects time strings (e.g., "20 mins") and creates clickable timers.
  - **Our Twist**: Allow parallel timers with persistent notifications.
- **"Wake Lock" (Keep Screen On)**:
  - **The Feature**: Prevents screen dimming during cooking.
  - **Why**: Essential for hands-free cooking.

### 2. From RecipeTin Eats (The Trust & Education Model)

_Focuses on explaining the "Why," not just the "How."_

- **"Why This Works" / Key Tips**:
  - **The Feature**: Collapsible boxes explaining the science behind steps.
  - **Our Twist**: Add a distinct "Chef's Note" field in the `Recipe` schema.
- **Process Shots**:
  - **The Feature**: Small photos/GIFs for specific difficult steps.
  - **Our Twist**: Allow image uploads per instruction step.

### 3. From AllRecipes / Food Network (The Community Data)

_Ugly sites, but rich data._

- **"I Made It" (Photo Reviews)**:
  - **The Feature**: Users upload photos of their own attempts.
  - **Our Twist**: Make this the primary form of social proof over star ratings.
- **The "Tweaks" Section**:
  - **The Feature**: Top comments often suggest improvements.
  - **Our Twist**: Formalize this into a "Remix" feature (Git-style forking).

### 4. From Pinterest (The Visual Collection)

_Where the dream starts._

- **Curated Collections (Boards)**:
  - **The Feature**: Grouping by vibe/occasion (e.g., "Rainy Day").
  - **Our Twist**: Make collections shareable via a single QR code.

### 🛑 Anti-Patterns (What NOT to Copy)

1.  **The "Life Story"**: No long personal essays before the recipe.
2.  **The "Click to Print" Ad Trap**: The default view must be clean.
3.  **Video Autoplay**: No noisy autoplay videos.

### Priority Features to Add to Backlog

| Feature                 | Source             | Effort | Value                |
| :---------------------- | :----------------- | :----- | :------------------- |
| **Interactive Timers**  | Paprika            | Medium | High                 |
| **"Keep Screen On"**    | Paprika            | Low    | Critical             |
| **Ingredient Scaling**  | Paprika/AllRecipes | Medium | High                 |
| **"I Made It" Photos**  | AllRecipes         | Medium | High                 |
| **Step-by-Step Photos** | RecipeTin Eats     | High   | Medium               |
| **Remix/Fork Recipe**   | Github/AllRecipes  | High   | Unique Selling Point |
