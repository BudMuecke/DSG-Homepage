import type { NextRequest } from 'next/server';
import pool from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const search = req.nextUrl.searchParams.get('search')?.trim() ?? '';
  const limit  = Math.min(parseInt(req.nextUrl.searchParams.get('limit') ?? '10', 10), 50);

  if (search.length < 2) {
    return Response.json([]);
  }

  try {
    const { rows } = await pool.query<{
      id: number; steam_id: string | null; name: string; total_matches: number;
    }>(
      `SELECT id, steam_id, name, total_matches
       FROM players
       WHERE name ILIKE $1 AND total_matches > 0
       ORDER BY total_matches DESC
       LIMIT $2`,
      [`%${search}%`, limit],
    );

    return Response.json(
      rows.map((r) => ({
        id:           r.id,
        steamId:      r.steam_id,
        name:         r.name,
        totalMatches: r.total_matches,
      })),
    );
  } catch (err) {
    console.error('[aar/players] search failed:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
