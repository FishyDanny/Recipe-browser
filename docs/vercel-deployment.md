# Vercel Deployment Guide

This project is configured to deploy on Vercel using PostgreSQL.

## 1. Push Repository

Push this repo to GitHub/GitLab/Bitbucket.

## 2. Create Vercel Project

1. Import the repository in Vercel.
2. Framework preset: Next.js.
3. Keep build command as default (`npm run build`).

## 3. Set Environment Variables in Vercel

Set these in Project Settings -> Environment Variables:

- `DATABASE_URL` (**must** start with `postgresql://` or `postgres://`, no surrounding quotes)
- `BETTER_AUTH_SECRET`
- `BETTER_AUTH_URL` (set to your production URL, e.g. `https://your-app.vercel.app`)
- `BETTER_AUTH_TRUSTED_ORIGINS` (include production URL and any preview domains you trust)
- `SENTRY_DSN` (optional)

Recommended `BETTER_AUTH_TRUSTED_ORIGINS` value:

```txt
https://your-app.vercel.app,https://*.vercel.app
```

If you connected Vercel Postgres:

- You can set `DATABASE_URL` to the value of `POSTGRES_PRISMA_URL` (pooled) for runtime.
- Use `POSTGRES_URL_NON_POOLING` for migration commands where needed.

## 4. Run Migrations

Before first production launch, apply migrations to the production DB:

```bash
npm run db:migrate:deploy
```

Run this from local/CI with the production `DATABASE_URL`.

If using Vercel Postgres, a reliable pattern is:

```bash
DATABASE_URL="$POSTGRES_URL_NON_POOLING" npm run db:migrate:deploy
```

## 5. Deploy

Trigger deployment from Vercel (or push to your default branch).

After deployment, verify:

1. Home page loads.
2. Registration/login works.
3. Recipe create/read routes work.
