import pool from '@/lib/db';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const { rows } = await pool.query<{
      id: number;
      name: string;
      start_date: string;
      end_date: string | null;
      snapshot: unknown;
    }>(`SELECT id, name, start_date, end_date, snapshot FROM seasons ORDER BY start_date DESC`);

    return Response.json(
      rows.map((r) => ({
        id:        r.id,
        name:      r.name,
        startDate: r.start_date,
        endDate:   r.end_date,
        snapshot:  r.snapshot ?? null,
      })),
    );
  } catch (err) {
    console.error('[aar/seasons] query failed:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
