import { type NextRequest } from 'next/server';
import { getServerStatus, setServerStatus } from '@/lib/server-status-cache';
import type { AarServerStatusPayload } from '@/lib/aar-types';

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

  let body: AarServerStatusPayload;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  setServerStatus(body);
  return Response.json({ ok: true });
}

export async function GET() {
  return Response.json(getServerStatus());
}
