# Production Deployment Guide

## Docker Deployment

### Prerequisites

- Docker + Docker Compose
- Environment variables configured (see `.env.example`)

### Run

```bash
docker compose up --build -d
```

### Persistence

- App database path: `/app/prisma/dev.db`
- Persistent volume: `prisma-data`

### Automated Backup Strategy

`docker-compose.yml` includes a `sqlite-backup` sidecar service that:

- reads the live database from the shared `prisma-data` volume
- writes timestamped backups to `prisma-backups`
- runs every 6 hours
- keeps 14 days of backups (older `.bak` files are pruned)

List available backups:

```bash
docker volume inspect recipe_browser_prisma-backups
```

### Restore Procedure

1. Stop the app container.
2. Copy a selected backup file from `prisma-backups` to `prisma-data` as `dev.db`.
3. Start services again with `docker compose up -d`.
