# Agentic Guidelines & Workflows

## 1. Environment & Commands

| Command           | Usage                    | Context                             |
| :---------------- | :----------------------- | :---------------------------------- |
| **Test (All)**    | `npm test`               | Runs Jest suite                     |
| **Test (Single)** | `npx jest -t "Pattern"`  | Runs specific test matching pattern |
| **Lint**          | `npm run lint`           | ESLint check                        |
| **Build**         | `npm run build`          | Next.js production build            |
| **Dev Server**    | `npm run dev`            | Local development (localhost:3000)  |
| **Docker Dev**    | `npm run dev:docker`     | Dockerized dev with hot reload      |
| **DB Migrate**    | `npm run db:migrate:dev` | Apply Prisma schema changes         |

## 2. The Gemini Protocol (Architecture Standards)

**Critical:** This project follows a strict Service-Layered Architecture. Agents must verify changes against `GEMINI_PROTOCOL.md` and `ARCHITECTURE.md`.

### Layered Structure

1.  **Service Layer (`src/services`)**:
    - **RESPONSIBILITY:** Pure business logic.
    - **CONSTRAINT:** NEVER return HTTP responses or call `redirect()`. Return JS objects or throw errors.
    - **DB:** Only this layer interacts directly with Prisma.
2.  **Controller Layer**:
    - **Web (`src/actions`)**: Server Actions for form submissions. Handles redirects & revalidation.
    - **API (`src/app/api`)**: JSON endpoints for non-web clients. Handles HTTP status codes.
3.  **Validation Layer (`src/schemas`)**: Shared Zod schemas.

### Code Style & Constraints

- **TypeScript**: STRICT mode. `any` type is **FORBIDDEN**. Use `unknown` or define interfaces.
- **State**: Use `Nuqs` for URL state (filters) and `React Query` for server state.
- **Fetching**: No `useEffect` for initial data fetching. Use React Server Components (RSC).
- **Styling**: Tailwind CSS v4. Use CSS variables for theming.
- **Imports**:
  - Prefer absolute imports (e.g., `@/components/...`).
  - Group imports: Built-in -> External -> Internal.
- **Naming**:
  - Files: `camelCase.ts` (utils/hooks), `PascalCase.tsx` (components).
  - Components: `PascalCase`.
  - Variables/Functions: `camelCase`.
  - Constants: `UPPER_SNAKE_CASE`.

## 3. Agentic Workflows

### Standard Feature Implementation Loop

When assigned a complex task, follow this `Delegate -> Implement -> Review` cycle.

#### Step 1: Architect (Planning)

- **Agent**: `sisyphus-junior` (Category: `ultrabrain`)
- **Action**: Analyze requirements against `GEMINI_PROTOCOL.md`.
- **Output**: A concise plan or `specs.md` defining:
  1.  Schema changes (if any).
  2.  Service method signatures.
  3.  Server Action/API endpoints.
  4.  Component updates.

#### Step 2: Developer (Implementation)

- **Agent**: `sisyphus-junior` (Category: `visual-engineering` for UI, `quick` for logic)
- **Action**: Write code.
- **Constraints**:
  - **MUST** create/update `src/services` logic FIRST.
  - **MUST** use Zod schemas for validation.
  - **MUST** run `npm run lint` before finishing.

#### Step 3: Sentinel (Security & Quality Review)

- **Agent**: `oracle` or `sisyphus-junior` (Self-Correction)
- **Action**: Review the implementation.
- **Checklist**:
  1.  **Security**: Are permissions checked in the Service layer? (Better Auth).
  2.  **Performance**: Are DB queries optimized? (No N+1).
  3.  **Architecture**: Did we leak DB logic into Components? (Violation).
  4.  **Style**: Are we using `any`? (Fail if yes).
- **Correction**: If checks fail, return to Step 2 with specific error details.

#### Step 4: Final Summary

- Create a summary of changes, listing modified files and verification steps (tests passed, lint passed).

---

## 4. Documentation & References

- `GEMINI_PROTOCOL.md`: The SSOT for architectural decisions.
- `ARCHITECTURE.md`: Detailed breakdown of the service layers.
- `README.md`: Project setup and tech stack overview.
