import { type NextRequest } from 'next/server';
import type { AarMatchEndPayload } from '@/lib/aar-types';
import { processMatchPayload } from '@/lib/match-upsert';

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

  let payload: AarMatchEndPayload;
  try {
    payload = await req.json();
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (!Array.isArray(payload.players)) {
    return Response.json({ error: 'players must be an array' }, { status: 400 });
  }

  try {
    const result = await processMatchPayload(payload);
    return Response.json({ ok: true, ...result });
  } catch (err) {
    console.error('[aar/match-end] failed:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
