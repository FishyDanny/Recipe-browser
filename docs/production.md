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

## Stop

```bash
docker compose down
```
