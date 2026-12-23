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

That is the local loop. For the production host see **Deploy auf dem Root-Server**
below — this project is deployed as a systemd service, not with `npm run start`.

---

## Deploy auf dem Root-Server (5.9.122.245)

The homepage frontend is a separate Angular project served as static files from the
webspace. What runs here is the API only: everything under `app/api/**`.

### Once

```bash
# 1. Service user and checkout
sudo useradd --system --user-group --no-create-home \
             --home-dir /opt/dsg-homepage --shell /usr/sbin/nologin dsg-api
sudo git clone https://github.com/BudMuecke/DSG-Homepage.git /opt/dsg-homepage
sudo chown -R dsg-api:dsg-api /opt/dsg-homepage

# 2. Environment. Readable by dsg-api, not world-readable. The build needs it too,
#    not just the running service: next.config.ts reads CORS_ALLOWED_ORIGIN at build
#    time and NEXT_PUBLIC_* values are inlined into the bundle. Root-only 0600 makes
#    `next build` log "Failed to load env from .env.local" and carry on with the
#    wrong CORS origin baked in.
sudo cp /opt/dsg-homepage/.env.local.example /opt/dsg-homepage/.env.local
sudo chown root:dsg-api /opt/dsg-homepage/.env.local
sudo chmod 640 /opt/dsg-homepage/.env.local
sudo $EDITOR /opt/dsg-homepage/.env.local
#    Required: BATTLEMETRICS_TOKEN, DISCORD_BOT_TOKEN, CORS_ALLOWED_ORIGIN,
#    NEXT_PUBLIC_BASE_URL. The ids (server, guild, invite, clan roles) are
#    already filled in by the example file.
#
#    NOT required for the homepage: DATABASE_URL, GAMESERVER_DB_URL and
#    AAR_WEBHOOK_SECRET. They belong to the AAR routes, and the AAR is a
#    separate external service that this backend has nothing to do with. The
#    frontend calls /api/discord-guild, /api/discord-events and
#    /api/server-status, none of which touch a database. Leave all three empty
#    and instrumentation.ts skips the gameserver sync cron by its own guard —
#    no connection attempts, no error spam. The Sprint 1 database steps below
#    apply only if the AAR routes are ever put back into use.

# 3. Service
sudo install -m 644 /opt/dsg-homepage/deploy/dsg-api.service \
                    /etc/systemd/system/dsg-api.service
sudo systemctl daemon-reload

# 4. First build and start
sudo bash /opt/dsg-homepage/deploy/update.sh
sudo systemctl enable dsg-api.service

# 5. Reverse proxy — its OWN file under conf.d, never appended to the Caddyfile
sudo install -d -o root -g root -m 0755 /etc/caddy/conf.d
sudo install -m 0644 -o root -g root /opt/dsg-homepage/deploy/Caddyfile.api \
                                     /etc/caddy/conf.d/api.caddy
sudo -u caddy caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
sudo systemctl reload caddy
sudo journalctl -u caddy -f      # watch the certificate being issued, then Ctrl-C
```

> `/etc/caddy/Caddyfile` belongs to the panel repo and is overwritten in full on every
> panel deploy (`squad-panel/deploy/Caddyfile`, installed per its DEPLOY.md section 8).
> It ends with `import /etc/caddy/conf.d/*.caddy`, which is what makes this file take
> effect — and what makes it survive the next panel deploy. Append the block to the
> Caddyfile directly and it is gone the next time somebody updates the panel.

Verify from outside:

```bash
curl -I https://api.dsg-gaming.de/api/server-status
```

Expected: a TLS handshake that completes and an `Access-Control-Allow-Origin` header
in the response. A handshake that fails with `ERR_SSL_PROTOCOL_ERROR` means Caddy has
no certificate for the host, which means the site block is not in the running config —
check `caddy adapt --config /etc/caddy/Caddyfile --adapter caddyfile | grep api.dsg`
before looking anywhere else.

### Every time after that

```bash
sudo bash /opt/dsg-homepage/deploy/update.sh
```

### Members' area („Meine DSG-Coins“, „Mein Clan“)

Needs the whitelister and the auth service in the versions that know it, so it goes live
last. Until all variables are set, `/api/mitglied` answers 503 and the rest is unaffected.

1. `openssl rand -hex 32` twice: one key for the auth service, one for the whitelister.
2. Auth service: `WEB_KEY` in `/opt/dsg-auth/.env.production`, then its `update.sh`.
3. Whitelister: `WHITELISTER_WEBAPIKEY` in the environment of its service, then restart.
4. Here: the block „Mitgliederbereich“ from `.env.local.example`, then `update.sh`.
5. `curl -s https://api.dsg-gaming.de/api/mitglied` answers „Bitte melde dich an.“
6. Upload the new build of `dsg-angular`.

### Two things that bite

**Port 3001, not 3000.** `squad-panel.service` already binds `127.0.0.1:3000` on this
host. Whichever service starts second would die with `EADDRINUSE`. The port is set in
`deploy/dsg-api.service` and repeated in `deploy/Caddyfile.api` — change one and the
other has to follow.

**`CORS_ALLOWED_ORIGIN` is not optional.** Without it `next.config.ts` falls back to
`https://dsg-gaming.de`, which is right in production but wrong anywhere else. Get it
wrong and the API answers normally while the browser discards every response.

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
dsgWebhookUrl: 'https://api.dsg-gaming.de/api/aar/match-end',
dsgWebhookSecret: '<same value as AAR_WEBHOOK_SECRET>',
```

Point the existing `statusWebhookUrl` at:

```
https://api.dsg-gaming.de/api/aar/server-status
```

### 5. Verify

After a match ends, check:

```bash
psql -d dsg_squadstats -c "SELECT id, map, player_count, ended_at FROM matches ORDER BY id DESC LIMIT 5;"
```

Live status endpoint (no auth):

```
GET https://api.dsg-gaming.de/api/aar/server-status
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
pm2 logs dsg-api

# systemd
journalctl -u dsg-api -f
```

Next.js logs match-end failures to stderr with prefix `[aar/match-end]`.
