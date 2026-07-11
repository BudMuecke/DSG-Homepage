import { type NextRequest } from 'next/server';
import { runSyncBatch } from '@/lib/gameserver-sync';

export const runtime = 'nodejs';

function verifySecret(req: NextRequest): boolean {
  const secret = process.env.AAR_WEBHOOK_SECRET;
  if (!secret) return false;
  return req.headers.get('authorization') === `Bearer ${secret}`;
}

export async function POST(req: NextRequest) {
  if (!verifySecret(req)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const serverId = process.env.GAMESERVER_SERVER_ID ?? 'unknown';

  try {
    const result = await runSyncBatch(serverId);
    return Response.json({ ok: true, ...result });
  } catch (err) {
    console.error('[aar/sync] failed:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
