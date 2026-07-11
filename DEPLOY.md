# DSG Homepage — Deploy Guide

Updated each sprint. Run steps in order on a fresh VPS or after pulling a new sprint.

---

## Prerequisites

- Node.js 20+
- PostgreSQL 14+ (local or remote)
- A domain pointing at your VPS

---

## Base Setup (all sprints)

```bash
git pull
npm ci
```

Copy and fill env:

```bash
cp .env.local.example .env.local
$EDITOR .env.local
```

Build and start:

```bash
npm run build
npm run start
```

Use a process manager (PM2, systemd) to keep it running and restart on crash.

---

## Sprint 1 — Data Pipeline

### 1. Create the database

```bash
psql -U postgres -c "CREATE DATABASE dsg_squadstats"
```

### 2. Run migration

```bash
psql -U postgres -d dsg_squadstats -f lib/migrations/001_initial.sql
```

Safe to re-run — all statements use `IF NOT EXISTS`.

### 3. Env vars to set

| Variable | Value |
|----------|-------|
| `DATABASE_URL` | `postgresql://user:password@localhost:5432/dsg_squadstats` |
| `AAR_WEBHOOK_SECRET` | Any long random string — must match `dsgWebhookSecret` in squad-aar plugin |

Generate a secret:

```bash
openssl rand -hex 32
```

### 4. Configure squad-aar plugin

In `squad-aar-logger.js` config:

```js
dsgWebhookUrl: 'https://dsg-gaming.de/api/aar/match-end',
dsgWebhookSecret: '<same value as AAR_WEBHOOK_SECRET>',
```

Point the existing `statusWebhookUrl` at:

```
https://dsg-gaming.de/api/aar/server-status
```

### 5. Verify

After a match ends, check:

```bash
psql -d dsg_squadstats -c "SELECT id, map, player_count, ended_at FROM matches ORDER BY id DESC LIMIT 5;"
```

Live status endpoint (no auth):

```
GET https://dsg-gaming.de/api/aar/server-status
```

---

## Sprint 2 — Core Dashboard

_To be written._

---

## Sprint 3 — Player Profiles

_To be written._

---

## Sprint 4 — Depth Features

_To be written._

---

## Sprint 5 — Community

_To be written._

---

## Sprint 6 — Gamification

Includes seeding badge definitions. Will add seed SQL + instructions here.

---

## Rollback

Each migration is additive. To roll back a sprint: drop only the tables it added (listed per-sprint above). No data in existing tables is destroyed by a migration.

---

## Logs

```bash
# PM2
pm2 logs dsg-squadstats

# systemd
journalctl -u dsg-squadstats -f
```

Next.js logs match-end failures to stderr with prefix `[aar/match-end]`.
