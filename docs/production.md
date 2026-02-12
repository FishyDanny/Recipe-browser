# Production Deployment Guide

## Docker Deployment

This application is containerized using Docker.

### Prerequisites

- Docker & Docker Compose
- Environment variables configured (see `.env.example`)

### Running with Docker

1. Build the image:

```bash
docker build -t recipe-browser .
```

2. Run the container:

```bash
docker run -p 3000:3000 \
  -v $(pwd)/production.db:/app/prisma/production.db \
  -e DATABASE_URL="file:/app/prisma/production.db" \
  --env-file .env \
  recipe-browser
```

### SQLite Persistence & Backup

SQLite database is stored as a file. To persist data across container restarts, mount a volume to the location of the database file.

**Backup Strategy:**
For simple backups, use a cron job to copy the database file to a secure location (e.g., S3) periodically.
Tools like `litestream` are recommended for streaming replication if needed.

Example cron job (runs every night at 3am):

```bash
0 3 * * * cp /path/to/production.db /path/to/backups/db_$(date +\%F).bak
```
