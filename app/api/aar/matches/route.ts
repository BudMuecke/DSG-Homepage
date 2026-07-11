import type { NextRequest } from 'next/server';
import pool from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const params     = req.nextUrl.searchParams;
  const season     = params.get('season') ?? 'alltime';
  const includeSeed = params.get('includeSeed') === 'true';
  const limit      = Math.min(parseInt(params.get('limit')  ?? '25', 10), 100);
  const offset     = Math.max(parseInt(params.get('offset') ?? '0',  10), 0);

  const conditions: string[] = [];
  const values: unknown[]    = [];

  if (!includeSeed) conditions.push('is_seed = FALSE');

  if (season !== 'alltime') {
    const seasonId = parseInt(season, 10);
    if (isNaN(seasonId)) {
      return Response.json({ error: 'Invalid season' }, { status: 400 });
    }
    values.push(seasonId);
    conditions.push(`season_id = $${values.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  try {
    const { rows: countRows } = await pool.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total FROM matches ${where}`,
      values,
    );

    values.push(limit, offset);
    const { rows } = await pool.query<{
      id: number; map: string | null; layer: string | null; gamemode: string | null;
      team1_name: string | null; team2_name: string | null;
      team1_tickets: number | null; team2_tickets: number | null;
      winner: number | null; duration_minutes: number | null;
      ended_at: string | null; player_count: number | null; is_seed: boolean;
    }>(
      `SELECT id, map, layer, gamemode, team1_name, team2_name,
              team1_tickets, team2_tickets, winner, duration_minutes,
              ended_at, player_count, is_seed
       FROM matches ${where}
       ORDER BY ended_at DESC NULLS LAST, id DESC
       LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values,
    );

    return Response.json({
      total: countRows[0].total,
      matches: rows.map((r) => ({
        id:              r.id,
        map:             r.map,
        layer:           r.layer,
        gamemode:        r.gamemode,
        team1Name:       r.team1_name,
        team2Name:       r.team2_name,
        team1Tickets:    r.team1_tickets,
        team2Tickets:    r.team2_tickets,
        winner:          r.winner,
        durationMinutes: r.duration_minutes,
        endedAt:         r.ended_at,
        playerCount:     r.player_count,
        isSeed:          r.is_seed,
      })),
    });
  } catch (err) {
    console.error('[aar/matches] query failed:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
