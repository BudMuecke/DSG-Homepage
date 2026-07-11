# Squad Stats Dashboard — Master Plan

## Goal

Full stats ecosystem for DSG community — alltime + seasonal leaderboards, player profiles, match history, community analytics, and gamification. Built into DSG Homepage. Replay integration is a separate plan.

---

## Data Sources

### 1. squad-aar Plugin (primary)

Sends two types of webhooks to DSG Homepage:

**`POST /api/aar/match-end`** — on every ROUND_ENDED:
- Map, layer, gamemode, team names, tickets, winner, duration
- All player stats: kills, deaths, wounds, revives, revived, teamkills, teamkilled, squad name, role, is_squad_leader
- All kill events: attacker, victim, weapon, is_teamkill, timestamp
- Full payload built from in-memory state (not DB query)

**`POST /api/aar/server-status`** — every 30s (already in plugin):
- currentMap, currentLayer, playerCount, isLive, matchDuration, lastMatchEnd
- Used for live match banner on homepage + activity tracking

### 2. BattleMetrics API (supplementary)

Already used in homepage for server status. Additional uses:
- **Activity heatmap** — historical player count by hour/day via `/servers/{id}/relationships/sessions`
- **Server population charts** — player count over time (weeks/months)
- **Peak hours** — when DSG server is most active
- No extra auth needed beyond existing `BATTLEMETRICS_SERVER_ID`

### 3. RCON via SquadJS (already abstracted)

Everything SquadJS captures from RCON is already in the plugin webhook. No direct RCON connection needed from Next.js.

---

## Architecture (Option C — Hybrid)

```
Game Server
  SquadJS
  └─ squad-aar plugin
       ├─ local PostgreSQL (operational, resilient — unchanged)
       ├─ ROUND_ENDED → POST /api/aar/match-end (full payload)
       └─ every 30s   → POST /api/aar/server-status

VPS
  Next.js (DSG Homepage)
  ├─ POST /api/aar/match-end      ← stores match data
  ├─ POST /api/aar/server-status  ← updates live status cache
  ├─ GET  /api/aar/*              ← serves dashboard
  └─ PostgreSQL (presentation store)

External
  BattleMetrics API → GET /api/aar/activity (heatmap)
```

---

## Database Schema (Prisma)

### Core tables

```prisma
model Season {
  id        Int       @id @default(autoincrement())
  name      String    @db.VarChar(64)   // "Season 1", "Allzeit"
  startDate DateTime
  endDate   DateTime?
  matches   Match[]
}

model Player {
  id             Int               @id @default(autoincrement())
  steamId        String?           @unique @db.VarChar(17)
  eosId          String?           @unique @db.VarChar(64)
  name           String            @db.VarChar(128)
  firstSeen      DateTime          @default(now())
  lastSeen       DateTime          @default(now())
  // Aggregate totals (incremented on each match-end)
  totalMatches   Int               @default(0)
  totalKills     Int               @default(0)
  totalDeaths    Int               @default(0)
  totalRevives   Int               @default(0)
  totalWounds    Int               @default(0)
  totalTeamkills Int               @default(0)
  totalWins      Int               @default(0)
  totalSlMatches Int               @default(0)  // matches as squad leader
  totalSlWins    Int               @default(0)  // wins as squad leader
  matchStats     PlayerMatchStat[]
  attackKills    KillEvent[]       @relation("attacker")
  victimKills    KillEvent[]       @relation("victim")
  badges         PlayerBadge[]
}

model Match {
  id              Int               @id @default(autoincrement())
  serverId        String?           @db.VarChar(64)
  map             String?           @db.VarChar(128)
  layer           String?           @db.VarChar(128)
  gamemode        String?           @db.VarChar(64)
  team1Name       String?           @db.VarChar(128)
  team2Name       String?           @db.VarChar(128)
  team1Tickets    Int?
  team2Tickets    Int?
  winner          Int?              // 1 or 2
  durationMinutes Int?
  startedAt       DateTime?
  endedAt         DateTime?
  playerCount     Int?
  isSeed          Boolean           @default(false)
  seasonId        Int?
  season          Season?           @relation(fields: [seasonId], references: [id])
  playerStats     PlayerMatchStat[]
  killEvents      KillEvent[]

  @@index([endedAt])
  @@index([seasonId])
  @@index([map])
}

model PlayerMatchStat {
  id            Int     @id @default(autoincrement())
  matchId       Int
  playerId      Int
  team          Int?
  squadName     String? @db.VarChar(64)
  role          String? @db.VarChar(64)
  kills         Int     @default(0)
  deaths        Int     @default(0)
  revives       Int     @default(0)
  revived       Int     @default(0)
  teamkills     Int     @default(0)
  teamkilled    Int     @default(0)
  wounds        Int     @default(0)
  isSquadLeader Boolean @default(false)
  match         Match   @relation(fields: [matchId], references: [id], onDelete: Cascade)
  player        Player  @relation(fields: [playerId], references: [id], onDelete: Cascade)

  @@unique([matchId, playerId])
  @@index([matchId])
  @@index([playerId])
}

model KillEvent {
  id         Int      @id @default(autoincrement())
  matchId    Int
  attackerId Int?
  victimId   Int?
  weapon     String?  @db.VarChar(128)
  isTeamkill Boolean  @default(false)
  timestamp  DateTime @default(now())
  match      Match    @relation(fields: [matchId], references: [id], onDelete: Cascade)
  attacker   Player?  @relation("attacker", fields: [attackerId], references: [id], onDelete: SetNull)
  victim     Player?  @relation("victim", fields: [victimId], references: [id], onDelete: SetNull)

  @@index([matchId])
  @@index([attackerId])
  @@index([victimId])
}

// Gamification
model Badge {
  id          Int           @id @default(autoincrement())
  key         String        @unique @db.VarChar(64)   // "kills_1000", "wins_50"
  name        String        @db.VarChar(64)
  description String        @db.VarChar(256)
  category    String        @db.VarChar(32)           // "milestone", "season", "special"
  players     PlayerBadge[]
}

model PlayerBadge {
  id        Int      @id @default(autoincrement())
  playerId  Int
  badgeId   Int
  awardedAt DateTime @default(now())
  seasonId  Int?     // null = alltime badge
  player    Player   @relation(fields: [playerId], references: [id], onDelete: Cascade)
  badge     Badge    @relation(fields: [badgeId], references: [id])

  @@unique([playerId, badgeId, seasonId])
}
```

### Derived stats (computed at query time, no extra tables)

| Stat | Source |
|------|--------|
| K/D | `totalKills / max(totalDeaths, 1)` |
| Win rate | `totalWins / totalMatches` |
| Revive ratio | `totalRevives / max(totalDeaths, 1)` |
| SL win rate | `totalSlWins / max(totalSlMatches, 1)` |
| Teamkill rate | `totalTeamkills / totalMatches` |
| Best map | GROUP BY map, AVG(kills) from PlayerMatchStat |
| Nemesis | TOP attacker_id in KillEvent WHERE victim_id = player |
| Favorite victim | TOP victim_id in KillEvent WHERE attacker_id = player |
| Most played with | Players sharing most common match_ids |
| Rival pair | Bidirectional kill count between two players |
| Win streak | Ordered match history scan |

---

## Feature Roadmap

### Phase 1 — Core (MVP)

**Homepage integration**
- `StatsBar`: total matches, total kills, top map, active player count
- Live match banner: when server is live, show current map + player count (from server-status webhook)

**Main `/stats` page**
- Season selector (alltime + seasons)
- Leaderboards (6 categories): kills · deaths · revives · wounds · K/D · matches played
- Medic leaderboard: revives only (no kills threshold)
- Match list: map, layer, winner, tickets, duration, date
- Map stats: matches played, avg duration, win rates per team
- Faction stats: win rate, avg tickets per faction

**Player profile `/stats/players/[steamId]`**
- Career header: name, K/D, win rate, matches, wins
- Stats grid: kills, deaths, revives, wounds, teamkills
- Match history (last 20, paginated)
- Top 5 weapons (from kill events)
- Nemesis + favorite victim

**Match detail `/stats/matches/[id]`**
- Teams scoreboard (kills, deaths, revives, wounds, role, squad)
- First blood, MVP, top weapon, top medic, top squad
- Kill feed (scrollable, filterable by teamkill)

### Phase 2 — Player Depth

**Player profile extensions**
- Best map (highest avg kills/match on each map)
- Favorite role + faction
- SL record (win rate as squad leader)
- Win/loss streak (current + best all-time)
- Season-over-season comparison chart
- Activity heatmap: hours/days this player is active (from match endedAt timestamps)

**Head-to-head `/stats/compare?a=[steamId]&b=[steamId]`**
- Side-by-side stat comparison (all career stats)
- H2H kills: how many times A killed B and vice versa
- Common matches: matches both played, individual results
- "Who won more shared matches?" summary

**Most played with**
- On player profile: top 5 squadmates (most shared match_ids)
- Shared win rate together

### Phase 3 — Community & Social

**Community page `/stats/community`**
- "DSG by the numbers" — total kills, revives, matches, hours played
- Activity heatmap: player count by hour of day / day of week (BattleMetrics data)
- Server population chart over time (BattleMetrics history)
- Peak hours display

**Rivalry board**
- Top 10 rival pairs: two players who killed each other most
- Displayed as "A vs B — A leads 47:39"

**"Hall of Shame"**
- Teamkill leaderboard (most teamkills all-time)
- Highest teamkill rate per match
- Shown with humor, not shame

**Match highlights feed**
- Close matches (ticket diff < 20) flagged
- "Blood bath" badge on matches with most total kills
- Longest match record

### Phase 4 — Gamification

**Badges/Achievements**

Milestone badges (awarded on match-end webhook if threshold crossed):
- Kills: 100, 500, 1000, 2500, 5000
- Revives: 50, 200, 500, 1000
- Matches: 10, 50, 100, 250
- Wins: 10, 50, 100
- SL wins: 10, 50

Special badges:
- "Erster Tropfen Blut" — achieved first blood in a match
- "Feldmediziner" — 10+ revives in a single match
- "Unverwundbar" — 10 kills, 0 deaths in a match
- "Freundliches Feuer" — 5+ teamkills in one match (shame badge)
- "Dauergast" — 250 matches played

Season awards (manual award at season end, stored as badges with seasonId):
- Best Rifleman, Best Medic, Best SL, Most Feared, Season MVP

**Streaks**
- Current win/loss streak displayed on player profile
- Best all-time win streak

**Season leaderboard freeze**
- At season end, snapshot leaderboard stored as JSON (fast read, no recalculation)
- Season winner highlighted on `/stats` with gold accent

### Phase 5 — Replay Integration (separate plan)

- FOB placement maps
- Positional heatmaps per player
- Vehicle usage stats
- Kill location clustering
- Squad cohesion metrics (how often players were near each other)

---

## API Routes

### Webhook receivers (POST)

| Route | Purpose |
|-------|---------|
| `POST /api/aar/match-end` | Receive full match payload, upsert all data, award badges |
| `POST /api/aar/server-status` | Cache live server state (in-memory or Redis) |

### Stats reads (GET)

| Route | Params | Purpose |
|-------|--------|---------|
| `GET /api/aar/stats` | — | Homepage StatsBar overview |
| `GET /api/aar/seasons` | — | Season list |
| `GET /api/aar/leaderboard` | `category, season, limit, offset` | Player rankings |
| `GET /api/aar/matches` | `season, includeSeed, limit, offset` | Match list |
| `GET /api/aar/matches/[id]` | — | Full match detail |
| `GET /api/aar/players/[steamId]` | `season` | Player profile |
| `GET /api/aar/players/[steamId]/matches` | `season, limit, offset` | Player match history |
| `GET /api/aar/players/[steamId]/weapons` | `season` | Top weapons |
| `GET /api/aar/players/[steamId]/rivals` | — | Nemesis + victims + rivalry |
| `GET /api/aar/compare` | `a, b` | Head-to-head two players |
| `GET /api/aar/maps` | `season` | Map stats |
| `GET /api/aar/factions` | `season` | Faction stats |
| `GET /api/aar/activity` | — | BattleMetrics heatmap data |
| `GET /api/aar/server-status` | — | Current live state |
| `GET /api/aar/rivalries` | `limit` | Top rival pairs community-wide |
| `GET /api/aar/community` | — | Community-wide aggregate stats |

---

## Plugin Changes (squad-aar repo)

**File:** `packages/squadjs-plugin/squad-aar-logger.js`

New config options:
```js
dsgWebhookUrl: {
  required: false,
  description: 'DSG Homepage URL (e.g. https://dsg-gaming.de/api/aar/match-end)',
  default: '',
},
dsgWebhookSecret: {
  required: false,
  description: 'Shared secret for DSG Homepage webhook auth.',
  default: '',
},
```

New method `notifyDsgWebhook()` — builds full payload from `this.currentMatch` in-memory (no DB query):
```js
{
  serverId, map, layer, gamemode,
  team1Name, team2Name, team1Tickets, team2Tickets, winner,
  durationMinutes, startedAt, endedAt, isSeed, playerCount,
  players: [{ steamId, eosId, name, team, kills, deaths, wounds,
              revives, revived, teamkills, teamkilled,
              squadName, role, isSquadLeader }],
  killEvents: [{ attackerSteamId, victimSteamId, weapon, isTeamkill, timestamp }]
}
```

Called after `saveMatch({ reason: 'round-ended' })`. Existing `notifyWebhook(matchId)` for squad-aar bot untouched.

`statusWebhookUrl` already sends every 30s — just point it at `https://dsg-gaming.de/api/aar/server-status`.

---

## Environment Variables

```env
# Stats DB
DATABASE_URL=postgresql://user:password@localhost:5432/dsg_homepage

# Webhook auth (same value as plugin dsgWebhookSecret)
AAR_WEBHOOK_SECRET=

# BattleMetrics (already exists)
BATTLEMETRICS_SERVER_ID=

```

---

## Implementation Order

### Sprint 1 — Data pipeline ✅
1. Prisma schema + migration + `lib/db.ts` singleton
2. `POST /api/aar/match-end` — full upsert: players, match, stats, kill events, badge check, aggregate increments
3. `POST /api/aar/server-status` — cache in memory (no DB write needed)
4. Plugin changes in squad-aar repo (PR)

### Sprint 2 — Core dashboard ✅
5. `GET /api/aar/stats` + StatsBar wiring on homepage
6. `GET /api/aar/leaderboard` + `GET /api/aar/seasons`
7. `GET /api/aar/matches` + `GET /api/aar/matches/[id]`
8. `GET /api/aar/maps` + `GET /api/aar/factions`
9. `/stats` page — season selector + leaderboard + match list + maps + factions tabs

### Sprint 3 — Player profiles ✅
10. `GET /api/aar/players/[steamId]` + weapons + rivals
11. `/stats/players/[steamId]` page
12. Player search (name lookup)

### Sprint 4 — Depth features ✅
13. `GET /api/aar/compare` + `/stats/compare` page
14. SL record, best map, streaks on player profile
15. Live match banner on homepage (server-status)

### Sprint 5 — Community ✅
16. Activity heatmap route (`/api/aar/activity`) — DB-backed (matches.ended_at + player_count), no BM sessions API needed
17. `/stats/community` page — DSG in Zahlen, activity heatmap (by hour/dow/30d history), rivalry board, hall of shame
18. Rivalry board (`/api/aar/rivalries`) + Hall of Shame (`/api/aar/community`)

### Sprint 6 — Gamification ✅
19. Badge definitions seeded into DB
20. Badge award logic in match-end webhook handler
21. Badge display on player profiles
22. Season snapshot on season close
23. Hall of Fame section

---

## Out of Scope (This Plan)

- Replay viewer (separate plan — Phase 5 above just notes integration points)
- Discord OAuth login (future — for players to claim their profile)
- Admin UI for season management (DB inserts directly for now)
- squad-aar Discord bot (stays in squad-aar repo, unaffected)
- Real-time kill feed via WebSocket (nice-to-have, not planned)
