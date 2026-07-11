---
name: project-dsg-homepage
description: "DSG (Deutsche Squad Gemeinschaft) homepage rebuild — stack, design system, feature set, sprint status, env vars"
metadata: 
  node_type: memory
  type: project
  originSessionId: e5c5b241-8323-44a5-a8ad-412495275a97
---

Next.js **16.2.7** (App Router) rebuild of dsg-gaming.de. Replaces SquadMS-hosted generic site.

**Stack:** Next.js 16, TypeScript, Tailwind CSS v4, SWR, `pg` (no ORM — Prisma dropped, crashed Mac during install)

**Design system:**
- BG: #0D0F0E, Card: #1A1C1B, Accent: #FFC40B (logo gold), Text: #F0EDE8, Muted: #7A7872
- Font: Barlow Condensed (display) + Inter (body)
- Style: dark tactical/military, editorial asymmetric layout

**Sections built:** Navbar, Hero, StatsBar, AboutSection, ServerStatus, DiscordEvents, ClanShowcase, DiscordWidget, Footer

**API routes:**
- `/api/server-status` — BattleMetrics
- `/api/discord-events` — Discord bot
- `/api/aar/match-end` — webhook receiver (squad-aar plugin → pg transaction)
- `/api/aar/server-status` — GET/POST live status (in-memory cache, no DB write)
- `/api/aar/stats` — homepage StatsBar overview (total matches/kills/top map/active players)
- `/api/aar/seasons` — season list
- `/api/aar/leaderboard` — player rankings (category, season, limit, offset)
- `/api/aar/matches` — match list (season, includeSeed, limit, offset)
- `/api/aar/matches/[id]` — full match detail with player scoreboard
- `/api/aar/maps` — map stats (matches, avg duration, win rates per team)
- `/api/aar/factions` — faction stats (win rate, avg tickets)
- `/api/aar/compare` — GET ?a=steamId&b=steamId; returns full profiles + h2h kills + common match wins
- `/api/aar/players/[steamId]` — now also returns bestMap, currentWinStreak, bestWinStreak

**Sprint status (plan: .claude/docs/plans/squad-stats-dashboard.md, deploy: DEPLOY.md):**
- Sprint 1 ✅ — pg pipeline: migration SQL, db singleton, match-end webhook, server-status cache
- Sprint 2 ✅ — all stats API routes + `/stats` page (leaderboard, matches, maps, factions tabs)
- Sprint 3 ✅ — player profiles: `/api/aar/players/[steamId]` + matches + weapons + rivals routes; `/stats/players/[steamId]` page; player name search on `/stats`
- Sprint 4 ✅ — compare API + `/stats/compare` page; bestMap + streaks on player profile; LiveMatchBanner (fixed below navbar, polls /api/aar/server-status every 30s, shows when isLive)
- Sprint 5–6 pending

**Env vars:**
- BATTLEMETRICS_SERVER_ID
- DISCORD_BOT_TOKEN + DISCORD_GUILD_ID
- NEXT_PUBLIC_DISCORD_INVITE + NEXT_PUBLIC_DISCORD_GUILD_ID
- NEXT_PUBLIC_BASE_URL (prod domain)
- DATABASE_URL — PostgreSQL connection string (`dsg_homepage` DB)
- AAR_WEBHOOK_SECRET — shared with squad-aar plugin (`dsgWebhookSecret`)

**Content still needed from user:**
- Squad battlefield screenshot → public/images/hero-bg.jpg
- Real clan descriptions for BS, IR58, 1.JgKp (hardcoded in ClanShowcase.tsx)
- Real external URLs for each clan
- Discord invite link, guild ID, bot token, BattleMetrics server ID

**Why:** SquadMS site functional but generic. User wants modern, character-driven showcase for Germany's largest Squad community (~200k members, since 2017).

**How to apply:** Preserve dark tactical aesthetic. No login/auth on homepage. Stats pages pull from squad-aar webhook pipeline into PostgreSQL, not external APIs. No ORM — use raw `pg` for all DB work.
