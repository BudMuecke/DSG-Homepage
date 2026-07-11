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

async function fetchPlayerProfile(steamId: string) {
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
  if (rows.length === 0) return null;

  const p = rows[0];

  const [bestMapResult, streakResult] = await Promise.all([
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
  ]);

  const { currentWinStreak, bestWinStreak } = computeStreaks(streakResult.rows);

  return {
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
    bestMap:          bestMapResult.rows[0]?.map ?? null,
    currentWinStreak,
    bestWinStreak,
  };
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const a = searchParams.get('a');
  const b = searchParams.get('b');

  if (!a || !b) {
    return Response.json({ error: 'Query params a and b (steamIds) required' }, { status: 400 });
  }
  if (a === b) {
    return Response.json({ error: 'Cannot compare a player with themselves' }, { status: 400 });
  }

  try {
    const [playerA, playerB] = await Promise.all([
      fetchPlayerProfile(a),
      fetchPlayerProfile(b),
    ]);

    if (!playerA) return Response.json({ error: `Player A not found: ${a}` }, { status: 404 });
    if (!playerB) return Response.json({ error: `Player B not found: ${b}` }, { status: 404 });

    const [h2hAB, h2hBA, commonResult] = await Promise.all([
      pool.query<{ count: string }>(
        `SELECT COUNT(*) FROM kill_events
         WHERE attacker_id = $1 AND victim_id = $2 AND is_teamkill = false`,
        [playerA.id, playerB.id],
      ),
      pool.query<{ count: string }>(
        `SELECT COUNT(*) FROM kill_events
         WHERE attacker_id = $1 AND victim_id = $2 AND is_teamkill = false`,
        [playerB.id, playerA.id],
      ),
      pool.query<{ common_matches: string; a_wins: string; b_wins: string }>(
        `SELECT
           COUNT(*) AS common_matches,
           SUM(CASE WHEN m.winner = pmsA.team THEN 1 ELSE 0 END) AS a_wins,
           SUM(CASE WHEN m.winner = pmsB.team THEN 1 ELSE 0 END) AS b_wins
         FROM player_match_stats pmsA
         JOIN player_match_stats pmsB
           ON pmsB.match_id = pmsA.match_id AND pmsB.player_id = $2
         JOIN matches m ON m.id = pmsA.match_id
         WHERE pmsA.player_id = $1
           AND m.winner IS NOT NULL
           AND pmsA.team IS NOT NULL
           AND pmsB.team IS NOT NULL`,
        [playerA.id, playerB.id],
      ),
    ]);

    const cm = commonResult.rows[0];

    return Response.json({
      playerA,
      playerB,
      h2h: {
        aKilledB:       parseInt(h2hAB.rows[0].count, 10),
        bKilledA:       parseInt(h2hBA.rows[0].count, 10),
        commonMatches:  parseInt(cm?.common_matches ?? '0', 10),
        aWinsInCommon:  parseInt(cm?.a_wins ?? '0', 10),
        bWinsInCommon:  parseInt(cm?.b_wins ?? '0', 10),
      },
    });
  } catch (err) {
    console.error('[aar/compare] query failed:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
