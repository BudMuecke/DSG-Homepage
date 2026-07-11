import type { NextRequest } from 'next/server';
import pool from '@/lib/db';
import type { SeasonSnapshot, SeasonSnapshotEntry } from '@/lib/aar-types';

export const runtime = 'nodejs';

function verifySecret(req: NextRequest): boolean {
  const secret = process.env.AAR_WEBHOOK_SECRET;
  if (!secret) return false;
  return req.headers.get('authorization') === `Bearer ${secret}`;
}

async function topN(
  seasonId: number,
  col: string,
  n = 3,
): Promise<SeasonSnapshotEntry[]> {
  const { rows } = await pool.query<{ steam_id: string | null; name: string; value: string }>(
    `SELECT p.steam_id, p.name, SUM(pms.${col})::int AS value
     FROM player_match_stats pms
     JOIN matches m ON m.id = pms.match_id
     JOIN players p ON p.id = pms.player_id
     WHERE m.season_id = $1 AND m.is_seed = false
     GROUP BY p.id, p.steam_id, p.name
     ORDER BY value DESC
     LIMIT $2`,
    [seasonId, n],
  );
  return rows.map((r) => ({ steamId: r.steam_id, name: r.name, value: parseInt(r.value, 10) }));
}

async function topKD(seasonId: number, n = 3): Promise<SeasonSnapshotEntry[]> {
  const { rows } = await pool.query<{ steam_id: string | null; name: string; value: string }>(
    `SELECT p.steam_id, p.name,
            ROUND(SUM(pms.kills)::numeric / GREATEST(SUM(pms.deaths), 1), 2) AS value
     FROM player_match_stats pms
     JOIN matches m ON m.id = pms.match_id
     JOIN players p ON p.id = pms.player_id
     WHERE m.season_id = $1 AND m.is_seed = false
     GROUP BY p.id, p.steam_id, p.name
     HAVING SUM(pms.deaths) >= 5
     ORDER BY value DESC
     LIMIT $2`,
    [seasonId, n],
  );
  return rows.map((r) => ({ steamId: r.steam_id, name: r.name, value: parseFloat(r.value) }));
}

async function topWins(seasonId: number, n = 3): Promise<SeasonSnapshotEntry[]> {
  const { rows } = await pool.query<{ steam_id: string | null; name: string; value: string }>(
    `SELECT p.steam_id, p.name,
            COUNT(*) FILTER (WHERE m.winner = pms.team)::int AS value
     FROM player_match_stats pms
     JOIN matches m ON m.id = pms.match_id
     JOIN players p ON p.id = pms.player_id
     WHERE m.season_id = $1 AND m.is_seed = false AND m.winner IS NOT NULL
     GROUP BY p.id, p.steam_id, p.name
     ORDER BY value DESC
     LIMIT $2`,
    [seasonId, n],
  );
  return rows.map((r) => ({ steamId: r.steam_id, name: r.name, value: parseInt(r.value, 10) }));
}

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  if (!verifySecret(req)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await ctx.params;
  const seasonId = parseInt(id, 10);
  if (isNaN(seasonId)) {
    return Response.json({ error: 'Invalid season id' }, { status: 400 });
  }

  try {
    const { rows } = await pool.query<{ id: number; end_date: string | null }>(
      'SELECT id, end_date FROM seasons WHERE id = $1',
      [seasonId],
    );
    if (rows.length === 0) {
      return Response.json({ error: 'Season not found' }, { status: 404 });
    }

    const [kills, revives, wins, kd] = await Promise.all([
      topN(seasonId, 'kills'),
      topN(seasonId, 'revives'),
      topWins(seasonId),
      topKD(seasonId),
    ]);

    const snapshot: SeasonSnapshot = {
      topKills:   kills,
      topRevives: revives,
      topWins:    wins,
      bestKD:     kd,
    };

    await pool.query(
      `UPDATE seasons SET end_date = COALESCE(end_date, NOW()), snapshot = $2 WHERE id = $1`,
      [seasonId, JSON.stringify(snapshot)],
    );

    return Response.json({ ok: true, seasonId, snapshot });
  } catch (err) {
    console.error('[aar/seasons/[id]/close] failed:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
