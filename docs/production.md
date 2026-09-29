# Production Deployment Guide (Self-Hosted Docker)

This guide is for running the app yourself with Docker.
For Vercel deployment, use `docs/vercel-deployment.md`.

## Prerequisites

- Docker
- Docker Compose
- `.env` configured from `.env.example`

## Start

```bash
docker compose up --build -d
```

## Services

- `app`: Next.js app on port `3000`
- `db`: PostgreSQL on port `5432`

## Migrations

After services are up, run schema migrations against PostgreSQL:

```bash
npm run db:migrate:deploy
```

`prisma migrate deploy` on an empty database now produces the full schema.
Before September 2026 several tables and columns (slugs, sponsors, Stripe
fields, meal plans, shopping lists) only existed through `prisma db push`, and
the migration history was missing them. `20260929010000_sync_schema_with_datamodel`
closes that gap.

### Existing databases created with `db push`

A database built with `db push` already has those objects, so running the
corrective migration against it would fail, and replaying
`20260514235313_rating_to_5_scale` would halve ratings that are already on the
1 to 5 scale. Mark the first three migrations as applied instead, then deploy
the rest:

```bash
npx prisma migrate resolve --applied 20260302120000_postgresql_baseline
npx prisma migrate resolve --applied 20260514235313_rating_to_5_scale
npx prisma migrate resolve --applied 20260929010000_sync_schema_with_datamodel
npm run db:migrate:deploy
```

Check the result with
`npx prisma migrate diff --from-url "$DATABASE_URL" --to-schema-datamodel prisma/schema.prisma --exit-code`,
which exits 0 when the database matches the schema.

## Stop

```bash
docker compose down
```
