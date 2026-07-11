import type { NextRequest } from 'next/server';
import pool from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const season = req.nextUrl.searchParams.get('season');

  const seasonClause =
    season && season !== 'alltime'
      ? `AND m.season_id = ${parseInt(season, 10)}`
      : '';

  try {
    const { rows } = await pool.query<{
      map: string;
      match_count: number;
      avg_duration: number | null;
      team1_wins: number;
      team2_wins: number;
      draws: number;
    }>(`
      SELECT
        map,
        COUNT(*)::int                                               AS match_count,
        ROUND(AVG(duration_minutes))::int                          AS avg_duration,
        COUNT(*) FILTER (WHERE winner = 1)::int                    AS team1_wins,
        COUNT(*) FILTER (WHERE winner = 2)::int                    AS team2_wins,
        COUNT(*) FILTER (WHERE winner IS NULL)::int                AS draws
      FROM matches m
      WHERE is_seed = FALSE AND map IS NOT NULL ${seasonClause}
      GROUP BY map
      ORDER BY COUNT(*) DESC
    `);

    return Response.json(
      rows.map((r) => ({
        map:               r.map,
        matchCount:        r.match_count,
        avgDurationMinutes: r.avg_duration,
        team1WinRate:      r.match_count > 0 ? r.team1_wins / r.match_count : 0,
        team2WinRate:      r.match_count > 0 ? r.team2_wins / r.match_count : 0,
        drawRate:          r.match_count > 0 ? r.draws / r.match_count : 0,
      })),
    );
  } catch (err) {
    console.error('[aar/maps] query failed:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
