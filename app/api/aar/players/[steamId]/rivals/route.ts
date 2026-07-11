import type { NextRequest } from 'next/server';
import pool from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(
  _req: NextRequest,
  ctx: RouteContext<'/api/aar/players/[steamId]/rivals'>,
) {
  const { steamId } = await ctx.params;

  try {
    const { rows: playerRows } = await pool.query<{ id: number }>(
      `SELECT id FROM players WHERE steam_id = $1`,
      [steamId],
    );

    if (playerRows.length === 0) {
      return Response.json({ error: 'Player not found' }, { status: 404 });
    }

    const playerId = playerRows[0].id;

    const [nemesisRes, victimRes] = await Promise.all([
      pool.query<{ player_id: number; steam_id: string | null; name: string; kills: number }>(
        `SELECT ke.attacker_id AS player_id, p.steam_id, p.name, COUNT(*)::int AS kills
         FROM kill_events ke
         JOIN players p ON p.id = ke.attacker_id
         WHERE ke.victim_id = $1 AND ke.is_teamkill = FALSE AND ke.attacker_id IS NOT NULL
         GROUP BY ke.attacker_id, p.steam_id, p.name
         ORDER BY kills DESC
         LIMIT 1`,
        [playerId],
      ),
      pool.query<{ player_id: number; steam_id: string | null; name: string; kills: number }>(
        `SELECT ke.victim_id AS player_id, p.steam_id, p.name, COUNT(*)::int AS kills
         FROM kill_events ke
         JOIN players p ON p.id = ke.victim_id
         WHERE ke.attacker_id = $1 AND ke.is_teamkill = FALSE AND ke.victim_id IS NOT NULL
         GROUP BY ke.victim_id, p.steam_id, p.name
         ORDER BY kills DESC
         LIMIT 1`,
        [playerId],
      ),
    ]);

    const toRival = (r: { player_id: number; steam_id: string | null; name: string; kills: number }) => ({
      playerId: r.player_id,
      steamId:  r.steam_id,
      name:     r.name,
      kills:    r.kills,
    });

    return Response.json({
      nemesis:       nemesisRes.rows.length > 0 ? toRival(nemesisRes.rows[0]) : null,
      favoriteVictim: victimRes.rows.length > 0 ? toRival(victimRes.rows[0]) : null,
    });
  } catch (err) {
    console.error('[aar/players/[steamId]/rivals] query failed:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
