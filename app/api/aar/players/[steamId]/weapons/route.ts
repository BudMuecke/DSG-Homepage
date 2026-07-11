import type { NextRequest } from 'next/server';
import pool from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(
  _req: NextRequest,
  ctx: RouteContext<'/api/aar/players/[steamId]/weapons'>,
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

    const { rows } = await pool.query<{ weapon: string; kills: number }>(
      `SELECT weapon, COUNT(*)::int AS kills
       FROM kill_events
       WHERE attacker_id = $1 AND is_teamkill = FALSE AND weapon IS NOT NULL
       GROUP BY weapon
       ORDER BY kills DESC
       LIMIT 10`,
      [playerId],
    );

    return Response.json(rows.map((r) => ({ weapon: r.weapon, kills: r.kills })));
  } catch (err) {
    console.error('[aar/players/[steamId]/weapons] query failed:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
