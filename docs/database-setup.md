# Database Setup Guide (Free Tier)

Recommended provider: **Neon Postgres (free tier)**.

Reason: it is free to start, works well with Prisma, and is reliable for small projects (your expected scale of ~300 lifetime users and low concurrency).

## 1. Create a Neon Project

1. Sign in to Neon.
2. Create a new project.
3. Create a database named `recipe_browser`.
4. Copy the connection string.

Use:
- pooled connection string for `DATABASE_URL` (runtime)
- non-pooled connection string for `DIRECT_URL` (migrations)

## 2. Configure Local Environment

Update `.env`:

```env
DATABASE_URL="postgresql://<user>:<password>@<host>-pooler/<db>?sslmode=require"
DIRECT_URL="postgresql://<user>:<password>@<host>/<db>?sslmode=require"
BETTER_AUTH_SECRET="<your-secret>"
BETTER_AUTH_URL="http://localhost:3000"
BETTER_AUTH_TRUSTED_ORIGINS="http://localhost:3000"
```

Do not wrap env values in extra quotes when setting them in Vercel UI.
The value must begin directly with `postgresql://` or `postgres://`.

## 3. Apply Database Schema

From project root:

```bash
npm install
npm run db:migrate:deploy
```

With Neon URLs explicitly:

```bash
DATABASE_URL="<pooled-url>" DIRECT_URL="<non-pooled-url>" npm run db:migrate:deploy
```

If you are starting fresh and only need current schema state:

```bash
npm run db:push
```

## 4. Verify Connection

Run:

```bash
npx prisma studio
```

If Prisma Studio opens and tables are visible, the DB setup is complete.

## 5. Optional: Docker Local Postgres

If you want local Postgres instead of Neon during development:

```bash
npm run dev:docker
```

Use this local URL in `.env`:

```env
DATABASE_URL="postgresql://recipe_browser:recipe_browser@localhost:5432/recipe_browser?schema=public"
DIRECT_URL="postgresql://recipe_browser:recipe_browser@localhost:5432/recipe_browser?schema=public"
```
