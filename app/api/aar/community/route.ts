import pool from '@/lib/db';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const [statsRes, shameRes] = await Promise.all([
      pool.query<{
        total_matches: number;
        total_kills: string;
        total_revives: string;
        total_players: number;
        total_minutes: string;
        avg_players: string;
      }>(
        `SELECT
           COUNT(*)::int                                          AS total_matches,
           (SELECT COALESCE(SUM(total_kills), 0)   FROM players) AS total_kills,
           (SELECT COALESCE(SUM(total_revives), 0) FROM players) AS total_revives,
           (SELECT COUNT(*)::int FROM players WHERE total_matches > 0) AS total_players,
           COALESCE(SUM(duration_minutes), 0)                    AS total_minutes,
           COALESCE(AVG(player_count), 0)                        AS avg_players
         FROM matches WHERE is_seed = FALSE`,
      ),
      pool.query<{
        id: number; steam_id: string | null; name: string;
        total_teamkills: number; total_matches: number; tk_per_match: number;
      }>(
        `SELECT id, steam_id, name, total_teamkills, total_matches,
                (total_teamkills::float / GREATEST(total_matches, 1)) AS tk_per_match
         FROM players
         WHERE total_teamkills > 0 AND total_matches >= 5
         ORDER BY total_teamkills DESC
         LIMIT 10`,
      ),
    ]);

    const s = statsRes.rows[0];

    return Response.json({
      stats: {
        totalMatches:       s.total_matches,
        totalKills:         Number(s.total_kills),
        totalRevives:       Number(s.total_revives),
        totalPlayers:       s.total_players,
        totalHoursPlayed:   Math.round(Number(s.total_minutes) / 60),
        avgPlayersPerMatch: parseFloat(parseFloat(s.avg_players).toFixed(1)),
      },
      hallOfShame: shameRes.rows.map((r) => ({
        playerId:       r.id,
        steamId:        r.steam_id,
        name:           r.name,
        totalTeamkills: r.total_teamkills,
        totalMatches:   r.total_matches,
        tkPerMatch:     parseFloat(r.tk_per_match.toFixed(2)),
      })),
    });
  } catch (err) {
    console.error('[aar/community] query failed:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
