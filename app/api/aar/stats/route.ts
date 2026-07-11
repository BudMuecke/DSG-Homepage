import pool from '@/lib/db';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const { rows } = await pool.query<{
      total_matches: number;
      total_kills: number;
      top_map: string | null;
      active_players: number;
    }>(`
      SELECT
        (SELECT COUNT(*)::int  FROM matches WHERE is_seed = FALSE)                         AS total_matches,
        (SELECT COALESCE(SUM(total_kills), 0)::int FROM players)                           AS total_kills,
        (SELECT map FROM matches WHERE is_seed = FALSE AND map IS NOT NULL
         GROUP BY map ORDER BY COUNT(*) DESC LIMIT 1)                                      AS top_map,
        (SELECT COUNT(*)::int  FROM players WHERE total_matches > 0)                       AS active_players
    `);

    const row = rows[0];
    return Response.json({
      totalMatches:  row.total_matches,
      totalKills:    row.total_kills,
      topMap:        row.top_map,
      activePlayers: row.active_players,
    });
  } catch (err) {
    console.error('[aar/stats] query failed:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
