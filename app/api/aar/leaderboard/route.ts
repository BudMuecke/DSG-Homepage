import type { NextRequest } from 'next/server';
import pool from '@/lib/db';
import type { LeaderboardCategory } from '@/lib/aar-types';

export const runtime = 'nodejs';

const VALID_CATEGORIES: LeaderboardCategory[] = ['kills', 'deaths', 'revives', 'wounds', 'kd', 'matches'];

const ORDER_BY: Record<LeaderboardCategory, string> = {
  kills:   'total_kills DESC',
  deaths:  'total_deaths DESC',
  revives: 'total_revives DESC',
  wounds:  'total_wounds DESC',
  kd:      'total_kills::float / GREATEST(total_deaths, 1) DESC',
  matches: 'total_matches DESC',
};

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;

  const rawCategory = params.get('category') ?? 'kills';
  const category: LeaderboardCategory = VALID_CATEGORIES.includes(rawCategory as LeaderboardCategory)
    ? (rawCategory as LeaderboardCategory)
    : 'kills';

  const season  = params.get('season') ?? 'alltime';
  const limit   = Math.min(parseInt(params.get('limit')  ?? '25', 10), 100);
  const offset  = Math.max(parseInt(params.get('offset') ?? '0',  10), 0);

  try {
    if (season === 'alltime') {
      return await allTimeLeaderboard(category, limit, offset);
    }

    const seasonId = parseInt(season, 10);
    if (isNaN(seasonId)) {
      return Response.json({ error: 'Invalid season' }, { status: 400 });
    }
    return await seasonLeaderboard(category, seasonId, limit, offset);
  } catch (err) {
    console.error('[aar/leaderboard] query failed:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}

async function allTimeLeaderboard(category: LeaderboardCategory, limit: number, offset: number) {
  const orderBy = ORDER_BY[category];

  const { rows: countRows } = await pool.query<{ total: number }>(
    `SELECT COUNT(*)::int AS total FROM players WHERE total_matches > 0`,
  );

  const { rows } = await pool.query<{
    id: number; steam_id: string | null; name: string;
    total_matches: number; total_kills: number; total_deaths: number;
    total_revives: number; total_wounds: number; total_teamkills: number; total_wins: number;
  }>(
    `SELECT id, steam_id, name,
            total_matches, total_kills, total_deaths, total_revives,
            total_wounds, total_teamkills, total_wins
     FROM players
     WHERE total_matches > 0
     ORDER BY ${orderBy}, name
     LIMIT $1 OFFSET $2`,
    [limit, offset],
  );

  return Response.json({
    category,
    season: 'alltime',
    total:   countRows[0].total,
    entries: rows.map((r, i) => toEntry(r, offset + i + 1)),
  });
}

async function seasonLeaderboard(category: LeaderboardCategory, seasonId: number, limit: number, offset: number) {
  const orderBy = ORDER_BY[category]
    .replace('total_kills',    'SUM(pms.kills)')
    .replace('total_deaths',   'SUM(pms.deaths)')
    .replace('total_revives',  'SUM(pms.revives)')
    .replace('total_wounds',   'SUM(pms.wounds)')
    .replace('total_matches',  'COUNT(DISTINCT pms.match_id)');

  const baseQuery = `
    FROM players p
    JOIN player_match_stats pms ON pms.player_id = p.id
    JOIN matches m ON m.id = pms.match_id
    WHERE m.is_seed = FALSE AND m.season_id = $1
    GROUP BY p.id, p.steam_id, p.name
  `;

  const { rows: countRows } = await pool.query<{ total: number }>(
    `SELECT COUNT(*)::int AS total FROM (SELECT p.id ${baseQuery}) sub`,
    [seasonId],
  );

  const { rows } = await pool.query<{
    id: number; steam_id: string | null; name: string;
    total_matches: number; total_kills: number; total_deaths: number;
    total_revives: number; total_wounds: number; total_teamkills: number; total_wins: number;
  }>(
    `SELECT p.id, p.steam_id, p.name,
            COUNT(DISTINCT pms.match_id)::int                                    AS total_matches,
            COALESCE(SUM(pms.kills),     0)::int                                 AS total_kills,
            COALESCE(SUM(pms.deaths),    0)::int                                 AS total_deaths,
            COALESCE(SUM(pms.revives),   0)::int                                 AS total_revives,
            COALESCE(SUM(pms.wounds),    0)::int                                 AS total_wounds,
            COALESCE(SUM(pms.teamkills), 0)::int                                 AS total_teamkills,
            COUNT(*) FILTER (WHERE m.winner IS NOT NULL AND m.winner = pms.team)::int AS total_wins
     ${baseQuery}
     ORDER BY ${orderBy}, p.name
     LIMIT $2 OFFSET $3`,
    [seasonId, limit, offset],
  );

  return Response.json({
    category,
    season: String(seasonId),
    total:   countRows[0].total,
    entries: rows.map((r, i) => toEntry(r, offset + i + 1)),
  });
}

function toEntry(
  r: {
    id: number; steam_id: string | null; name: string;
    total_matches: number; total_kills: number; total_deaths: number;
    total_revives: number; total_wounds: number; total_teamkills: number; total_wins: number;
  },
  rank: number,
) {
  return {
    rank,
    playerId:      r.id,
    steamId:       r.steam_id,
    name:          r.name,
    totalMatches:  r.total_matches,
    totalKills:    r.total_kills,
    totalDeaths:   r.total_deaths,
    totalRevives:  r.total_revives,
    totalWounds:   r.total_wounds,
    totalTeamkills: r.total_teamkills,
    totalWins:     r.total_wins,
    kd:            parseFloat((r.total_kills / Math.max(r.total_deaths, 1)).toFixed(2)),
    winRate:       r.total_matches > 0 ? parseFloat((r.total_wins / r.total_matches).toFixed(3)) : 0,
  };
}
