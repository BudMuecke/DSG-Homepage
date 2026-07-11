import type { NextRequest } from 'next/server';
import pool from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const season = req.nextUrl.searchParams.get('season');

  const seasonClause =
    season && season !== 'alltime'
      ? `AND season_id = ${parseInt(season, 10)}`
      : '';

  try {
    const { rows } = await pool.query<{
      faction: string;
      match_count: number;
      wins: number;
      avg_tickets: number | null;
    }>(`
      SELECT
        faction,
        COUNT(*)::int                       AS match_count,
        SUM(won::int)::int                  AS wins,
        ROUND(AVG(tickets))::int            AS avg_tickets
      FROM (
        SELECT team1_name AS faction, (winner = 1) AS won, team1_tickets AS tickets
        FROM matches
        WHERE is_seed = FALSE AND team1_name IS NOT NULL ${seasonClause}
        UNION ALL
        SELECT team2_name AS faction, (winner = 2) AS won, team2_tickets AS tickets
        FROM matches
        WHERE is_seed = FALSE AND team2_name IS NOT NULL ${seasonClause}
      ) t
      GROUP BY faction
      ORDER BY COUNT(*) DESC
    `);

    return Response.json(
      rows.map((r) => ({
        faction:    r.faction,
        matchCount: r.match_count,
        winRate:    r.match_count > 0 ? r.wins / r.match_count : 0,
        avgTickets: r.avg_tickets,
      })),
    );
  } catch (err) {
    console.error('[aar/factions] query failed:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
