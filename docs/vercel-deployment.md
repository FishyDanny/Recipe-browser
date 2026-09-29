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

- `DATABASE_URL` (pooled URL, **must** start with `postgresql://` or `postgres://`, no surrounding quotes)
- `DIRECT_URL` (non-pooled URL for Prisma migrations)
- `BETTER_AUTH_SECRET`
- `BETTER_AUTH_URL` (set to your production URL, e.g. `https://your-app.vercel.app`)
- `BETTER_AUTH_TRUSTED_ORIGINS` (exact origins only; wildcards are ignored)
- `NEXT_PUBLIC_SITE_URL` (the public address, used for canonical links)
- `SENTRY_DSN` (optional)

Recommended `BETTER_AUTH_TRUSTED_ORIGINS` value:

```txt
https://your-app.vercel.app
```

Do not add `https://*.vercel.app`: every site deployed on Vercel would then pass
the sign-in origin check. The current deployment's own `VERCEL_URL` is trusted
automatically, so preview deployments still work.

If you connected Vercel Postgres:

- Set `DATABASE_URL` to `POSTGRES_PRISMA_URL` (pooled) for runtime.
- Set `DIRECT_URL` to `POSTGRES_URL_NON_POOLING` (non-pooled) for Prisma migrations.

## 4. Run Migrations

**Existing database made with `prisma db push`?** Do not run `migrate deploy` on it
straight away: the corrective migration would fail on columns that already exist,
and the old rating migration would halve ratings. Back it up, then follow
"Existing databases created with `db push`" in [`production.md`](production.md)
(mark the first three migrations applied, deploy the rest, check that
`migrate diff --exit-code` returns 0). Migrate before deploying this code: Better
Auth 1.7 will not start without the new `account` columns, and the app reads
`user.role` and `Recipe.measureSystem`.

Before first production launch, apply migrations to the production DB:

```bash
npm run db:migrate:deploy
```

Run this from local/CI with the production non-pooled URL (`DIRECT_URL`).

If using Vercel Postgres, a reliable pattern is:

```bash
DATABASE_URL="$POSTGRES_URL_NON_POOLING" npm run db:migrate:deploy
```

Or set both values explicitly:

```bash
DATABASE_URL="$POSTGRES_PRISMA_URL" DIRECT_URL="$POSTGRES_URL_NON_POOLING" npm run db:migrate:deploy
```

## 5. Deploy

Trigger deployment from Vercel (or push to your default branch).

After deployment, verify:

1. Home page loads.
2. Registration/login works.
3. Recipe create/read routes work.
