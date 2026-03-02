# RecipeBrowser

A social recipe sharing app built with Next.js, Prisma, Better Auth, and Tailwind.

## Stack

- Next.js (App Router)
- TypeScript (strict)
- Prisma ORM
- PostgreSQL
- Better Auth
- Tailwind CSS v4

## Local Development (Hot Reload)

### Prerequisites

- Node.js 20+
- npm
- PostgreSQL (or use Docker)

### Setup

1. Install dependencies:

```bash
npm install
```

2. Create env file:

```bash
cp .env.example .env
```

3. Apply schema:

```bash
npm run db:push
```

4. Run dev server (hot reload enabled):

```bash
npm run dev
```

Open `http://localhost:3000`.

## Docker Development (Hot Reload)

Run with live reload and mounted source files:

```bash
npm run dev:docker
```

Stop containers:

```bash
npm run dev:docker:down
```

## Self-Hosted Docker (Production-Like)

```bash
docker compose up --build -d
```

This starts:

- `app` (Next.js standalone runtime)
- `db` (PostgreSQL)

## Deployment (Vercel + Managed DB)

See:

- `docs/database-setup.md`
- `docs/vercel-deployment.md`

## Docs

- `docs/production.md`
- `docs/database-setup.md`
- `docs/vercel-deployment.md`
- `docs/proposal.md`
- `docs/TASKS.md`
- `docs/unchecked-user-stories-implementation.md`
