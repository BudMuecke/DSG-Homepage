import pool from '@/lib/db';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const [hourRes, dowRes, historyRes] = await Promise.all([
      pool.query<{ hour: number; avg_players: string }>(
        `SELECT EXTRACT(hour FROM ended_at)::int AS hour,
                AVG(player_count) AS avg_players
         FROM matches
         WHERE ended_at IS NOT NULL AND player_count IS NOT NULL AND is_seed = FALSE
         GROUP BY hour
         ORDER BY hour`,
      ),
      pool.query<{ dow: number; avg_players: string }>(
        `SELECT EXTRACT(dow FROM ended_at)::int AS dow,
                AVG(player_count) AS avg_players
         FROM matches
         WHERE ended_at IS NOT NULL AND player_count IS NOT NULL AND is_seed = FALSE
         GROUP BY dow
         ORDER BY dow`,
      ),
      pool.query<{ date: string; avg_players: string }>(
        `SELECT DATE(ended_at)::text AS date, AVG(player_count) AS avg_players
         FROM matches
         WHERE ended_at >= NOW() - INTERVAL '30 days'
           AND player_count IS NOT NULL
           AND is_seed = FALSE
         GROUP BY date
         ORDER BY date`,
      ),
    ]);

    const byHour = Array.from({ length: 24 }, (_, i) => {
      const row = hourRes.rows.find((r) => r.hour === i);
      return row ? Math.round(parseFloat(row.avg_players)) : 0;
    });

    const byDow = Array.from({ length: 7 }, (_, i) => {
      const row = dowRes.rows.find((r) => r.dow === i);
      return row ? Math.round(parseFloat(row.avg_players)) : 0;
    });

    const history = historyRes.rows.map((r) => ({
      date: r.date,
      avg: Math.round(parseFloat(r.avg_players)),
    }));

    return Response.json({ byHour, byDow, history });
  } catch (err) {
    console.error('[aar/activity] query failed:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
