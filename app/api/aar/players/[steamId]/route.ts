import type { NextRequest } from 'next/server';
import pool from '@/lib/db';

export const runtime = 'nodejs';

function computeStreaks(rows: Array<{ winner: number; team: number }>) {
  let best = 0, current = 0;
  for (const row of rows) {
    if (row.winner === row.team) {
      current++;
      if (current > best) best = current;
    } else {
      current = 0;
    }
  }
  return { currentWinStreak: current, bestWinStreak: best };
}

export async function GET(
  _req: NextRequest,
  ctx: RouteContext<'/api/aar/players/[steamId]'>,
) {
  const { steamId } = await ctx.params;

  try {
    const { rows } = await pool.query<{
      id: number; steam_id: string | null; name: string;
      first_seen: string; last_seen: string;
      total_matches: number; total_kills: number; total_deaths: number;
      total_revives: number; total_wounds: number; total_teamkills: number;
      total_wins: number; total_sl_matches: number; total_sl_wins: number;
    }>(
      `SELECT id, steam_id, name, first_seen, last_seen,
              total_matches, total_kills, total_deaths, total_revives,
              total_wounds, total_teamkills, total_wins,
              total_sl_matches, total_sl_wins
       FROM players WHERE steam_id = $1`,
      [steamId],
    );

    if (rows.length === 0) {
      return Response.json({ error: 'Player not found' }, { status: 404 });
    }

    const p = rows[0];

    const [bestMapResult, streakResult, badgesResult] = await Promise.all([
      pool.query<{ map: string }>(
        `SELECT m.map
         FROM player_match_stats pms
         JOIN matches m ON m.id = pms.match_id
         WHERE pms.player_id = $1 AND m.map IS NOT NULL AND m.is_seed = FALSE
         GROUP BY m.map
         HAVING COUNT(*) >= 3
         ORDER BY AVG(pms.kills) DESC, COUNT(*) DESC
         LIMIT 1`,
        [p.id],
      ),
      pool.query<{ winner: number; team: number }>(
        `SELECT m.winner, pms.team
         FROM player_match_stats pms
         JOIN matches m ON m.id = pms.match_id
         WHERE pms.player_id = $1
           AND m.winner IS NOT NULL
           AND pms.team IS NOT NULL
           AND m.ended_at IS NOT NULL
           AND m.is_seed = FALSE
         ORDER BY m.ended_at ASC`,
        [p.id],
      ),
      pool.query<{
        key: string; name: string; description: string; category: string;
        awarded_at: string; season_id: number | null;
      }>(
        `SELECT b.key, b.name, b.description, b.category, pb.awarded_at, pb.season_id
         FROM player_badges pb JOIN badges b ON b.id = pb.badge_id
         WHERE pb.player_id = $1
         ORDER BY pb.awarded_at DESC`,
        [p.id],
      ),
    ]);

    const bestMap = bestMapResult.rows[0]?.map ?? null;
    const { currentWinStreak, bestWinStreak } = computeStreaks(streakResult.rows);
    const badges = badgesResult.rows.map((b) => ({
      key:         b.key,
      name:        b.name,
      description: b.description,
      category:    b.category,
      awardedAt:   b.awarded_at,
      seasonId:    b.season_id,
    }));

    return Response.json({
      id:               p.id,
      steamId:          p.steam_id,
      name:             p.name,
      firstSeen:        p.first_seen,
      lastSeen:         p.last_seen,
      totalMatches:     p.total_matches,
      totalKills:       p.total_kills,
      totalDeaths:      p.total_deaths,
      totalRevives:     p.total_revives,
      totalWounds:      p.total_wounds,
      totalTeamkills:   p.total_teamkills,
      totalWins:        p.total_wins,
      totalSlMatches:   p.total_sl_matches,
      totalSlWins:      p.total_sl_wins,
      kd:               parseFloat((p.total_kills / Math.max(p.total_deaths, 1)).toFixed(2)),
      winRate:          p.total_matches > 0 ? parseFloat((p.total_wins / p.total_matches).toFixed(3)) : 0,
      slWinRate:        p.total_sl_matches > 0 ? parseFloat((p.total_sl_wins / p.total_sl_matches).toFixed(3)) : 0,
      bestMap,
      currentWinStreak,
      bestWinStreak,
      badges,
    });
  } catch (err) {
    console.error('[aar/players/[steamId]] query failed:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
