# System Architecture: Gemini Protocol v2

## Overview

The application uses a strict service-layered model so Web, Mobile, and Desktop clients can reuse the same business logic.

## Directory Structure

```text
src/
|-- app/                  # Presentation layer (Next.js App Router)
|   |-- api/              # API controllers (mobile/desktop/json clients)
|   `-- recipes/          # Web pages (RSC + client components)
|-- actions/              # Server action controllers (web mutations)
|-- services/             # Business logic layer
|-- schemas/              # Shared Zod validation
|-- lib/                  # Infrastructure adapters (prisma, auth, external SDKs)
`-- components/           # Reusable UI components
```

## Layer Rules

### Service Layer (`src/services`)

- Contains business rules and permissions.
- Can call Prisma and external providers.
- Returns typed objects or throws errors.
- Must not return `NextResponse` or call `redirect()`.

### Controller Layer

- Server Actions (`src/actions`):
  - validate with Zod
  - call services
  - revalidate + redirect for web UX
- API Routes (`src/app/api`):
  - validate with Zod
  - call services
  - map errors to HTTP status codes

### Validation Layer (`src/schemas`)

- Shared schema contracts for forms, actions, and APIs.
- Acts as input boundary for all mutations.

## Runtime Architecture (Mermaid)

```mermaid
flowchart LR
    subgraph Clients
        Web[Web App]
        Mobile[Mobile Wrapper]
        Desktop[Desktop Wrapper]
    end

    subgraph Presentation["Next.js App Router"]
        Pages[RSC + Client Components]
        Actions[Server Actions]
        APIs[API Routes]
    end

    subgraph Domain["Service Layer"]
        RecipeService[Recipe Service]
        DiscoveryService[Discovery Service]
        InteractionService[Interaction Service]
        ImportService[Import Service]
        ModerationService[Moderation Service]
        BillingService[Subscription Service]
        PlannerService[Meal Plan Service]
    end

    subgraph Validation
        Zod[Shared Zod Schemas]
    end

    subgraph Infra["Infrastructure Layer"]
        Prisma[Prisma Client]
        Auth[Better Auth]
        Storage[Object Storage]
        AI[AI Provider]
        Billing[Billing Provider]
        Moderation[Moderation Provider]
        Sentry[Sentry]
    end

    DB[(PostgreSQL)]

    Web --> Pages
    Mobile --> APIs
    Desktop --> APIs

    Pages --> Actions
    Actions --> Zod
    APIs --> Zod

    Actions --> Domain
    APIs --> Domain

    Domain --> Prisma
    Prisma --> DB

    Domain --> Auth
    Domain --> Storage
    Domain --> AI
    Domain --> Billing
    Domain --> Moderation
    Pages --> Sentry
    APIs --> Sentry
```

## Planned Feature Module Mapping

```mermaid
flowchart TD
    TimerUI[Interactive Timers UI] --> TimerSvc[Timer Parsing Service]
    SmartImportUI[Smart Import UI] --> ImportSvc[Import Service]
    ModHooks[Content Moderation Hooks] --> ModerationSvc[Moderation Service]
    DiscoveryUI[Enhanced Discovery UI] --> DiscoverySvc[Discovery Service]
    PantryUI[Pantry Search UI] --> PantrySvc[Pantry Search Service]
    PlannerUI[Meal Plan UI] --> PlannerSvc[Meal Plan Service]
    ProGate[Pro Gatekeeper] --> SubscriptionSvc[Subscription Service]

    ImportSvc --> RecipeSvc[Recipe Service]
    PantrySvc --> RecipeSvc
    DiscoverySvc --> RecipeSvc
    PlannerSvc --> RecipeSvc

    RecipeSvc --> Prisma[(Prisma + PostgreSQL)]
    ModerationSvc --> ExternalMod[Moderation Provider]
    PlannerSvc --> ExternalAI[AI Provider]
    SubscriptionSvc --> ExternalBill[Billing Provider]
```
