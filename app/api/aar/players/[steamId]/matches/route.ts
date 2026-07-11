import type { NextRequest } from 'next/server';
import pool from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(
  req: NextRequest,
  ctx: RouteContext<'/api/aar/players/[steamId]/matches'>,
) {
  const { steamId } = await ctx.params;
  const params = req.nextUrl.searchParams;
  const limit  = Math.min(parseInt(params.get('limit')  ?? '20', 10), 100);
  const offset = Math.max(parseInt(params.get('offset') ?? '0',  10), 0);

  try {
    const { rows: playerRows } = await pool.query<{ id: number }>(
      `SELECT id FROM players WHERE steam_id = $1`,
      [steamId],
    );

    if (playerRows.length === 0) {
      return Response.json({ error: 'Player not found' }, { status: 404 });
    }

    const playerId = playerRows[0].id;

    const { rows: countRows } = await pool.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total
       FROM player_match_stats pms
       JOIN matches m ON m.id = pms.match_id
       WHERE pms.player_id = $1`,
      [playerId],
    );

    const { rows } = await pool.query<{
      match_id: number; map: string | null; layer: string | null;
      winner: number | null; duration_minutes: number | null; ended_at: string | null;
      team: number | null; kills: number; deaths: number; revives: number;
      wounds: number; teamkills: number; is_squad_leader: boolean;
    }>(
      `SELECT m.id AS match_id, m.map, m.layer, m.winner, m.duration_minutes, m.ended_at,
              pms.team, pms.kills, pms.deaths, pms.revives, pms.wounds, pms.teamkills, pms.is_squad_leader
       FROM player_match_stats pms
       JOIN matches m ON m.id = pms.match_id
       WHERE pms.player_id = $1
       ORDER BY m.ended_at DESC NULLS LAST
       LIMIT $2 OFFSET $3`,
      [playerId, limit, offset],
    );

    return Response.json({
      total: countRows[0].total,
      matches: rows.map((r) => ({
        matchId:         r.match_id,
        map:             r.map,
        layer:           r.layer,
        winner:          r.winner,
        team:            r.team,
        kills:           r.kills,
        deaths:          r.deaths,
        revives:         r.revives,
        wounds:          r.wounds,
        teamkills:       r.teamkills,
        isSquadLeader:   r.is_squad_leader,
        durationMinutes: r.duration_minutes,
        endedAt:         r.ended_at,
      })),
    });
  } catch (err) {
    console.error('[aar/players/[steamId]/matches] query failed:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
