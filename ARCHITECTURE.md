# System Architecture: The 'Gemini Protocol' v2

## Overview
To ensure scalability, testability, and code reuse across Web, Mobile (iOS/Android), and Desktop clients, this project adopts a strict **Service-Layered Architecture**.

## Directory Structure

```
src/
├── app/                  # Presentation Layer (Next.js App Router)
│   ├── api/              # REST Controllers (for Mobile/Desktop/External)
│   └── recipes/          # Web Views (React Server Components)
├── actions/              # Server Action Controllers (for Web Forms)
├── services/             # Service Layer (Business Logic)
├── schemas/              # Validation Layer (Zod Schemas)
├── lib/                  # Infrastructure Layer (DB Connection, Auth)
└── components/           # UI Library
```

## The Layers

### 1. Service Layer (`src/services`)
**Responsibility**: The brain of the application. Contains ALL business logic.
- **Rules**:
  - NEVER returns HTTP Responses (no `NextResponse`).
  - NEVER calls `redirect()`.
  - Returns plain JavaScript objects or throws standard Errors.
  - Interacts directly with Prisma/DB.
- **Example**: `RecipeService.createRecipe(data, userId)`

### 2. Controller Layer
**Responsibility**: Handling the "Request/Response" lifecycle.

#### A. Server Actions (`src/actions`) - For WEB
- **Role**: Handles form submissions from React Client Components.
- **Behavior**:
  - Validates input using `src/schemas`.
  - Calls `Service Layer`.
  - Revalidates Next.js cache (`revalidatePath`).
  - Redirects user (`redirect`).

#### B. API Routes (`src/app/api`) - For MOBILE/DESKTOP
- **Role**: JSON endpoints for non-browser clients (iOS/Android).
- **Behavior**:
  - Validates input.
  - Calls `Service Layer`.
  - Returns JSON `NextResponse.json()`.
  - Handles HTTP status codes (200, 400, 500).

### 3. Validation Layer (`src/schemas`)
- **Role**: Shared Zod schemas to ensure inputs are identical for both Web and Mobile.

---

## Why this structure?
1.  **Code Reuse**: The complex logic of "Creating a Recipe" (parsing ingredients, calculating nutrition, saving to DB) is written ONCE in `RecipeService`. Both the Web Form and the iPhone App use this same function.
2.  **Testability**: We can write unit tests for `RecipeService` without needing to mock a fake Browser Request or Next.js context.
3.  **Type Safety**: Zod schemas shared between frontend forms and backend validation ensure end-to-end type safety.

