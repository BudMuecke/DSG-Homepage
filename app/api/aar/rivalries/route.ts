import type { NextRequest } from 'next/server';
import pool from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const limit = Math.min(parseInt(req.nextUrl.searchParams.get('limit') ?? '10', 10), 20);

  try {
    const { rows } = await pool.query<{
      player_a_id: number; player_a_name: string; player_a_steam_id: string | null;
      player_b_id: number; player_b_name: string; player_b_steam_id: string | null;
      a_killed_b: number; b_killed_a: number; total_kills: number;
    }>(
      `WITH kills_agg AS (
        SELECT attacker_id, victim_id, COUNT(*)::int AS kills
        FROM kill_events
        WHERE is_teamkill = FALSE
          AND attacker_id IS NOT NULL
          AND victim_id IS NOT NULL
        GROUP BY attacker_id, victim_id
      )
      SELECT
        k1.attacker_id   AS player_a_id,
        pa.name          AS player_a_name,
        pa.steam_id      AS player_a_steam_id,
        k1.victim_id     AS player_b_id,
        pb.name          AS player_b_name,
        pb.steam_id      AS player_b_steam_id,
        k1.kills         AS a_killed_b,
        COALESCE(k2.kills, 0) AS b_killed_a,
        (k1.kills + COALESCE(k2.kills, 0)) AS total_kills
      FROM kills_agg k1
      LEFT JOIN kills_agg k2
        ON k2.attacker_id = k1.victim_id AND k2.victim_id = k1.attacker_id
      JOIN players pa ON pa.id = k1.attacker_id
      JOIN players pb ON pb.id = k1.victim_id
      WHERE k1.attacker_id < k1.victim_id
      ORDER BY total_kills DESC
      LIMIT $1`,
      [limit],
    );

    return Response.json(
      rows.map((r) => ({
        playerA: { id: r.player_a_id, steamId: r.player_a_steam_id, name: r.player_a_name },
        playerB: { id: r.player_b_id, steamId: r.player_b_steam_id, name: r.player_b_name },
        aKilledB: r.a_killed_b,
        bKilledA: r.b_killed_a,
        total:    r.total_kills,
      })),
    );
  } catch (err) {
    console.error('[aar/rivalries] query failed:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
