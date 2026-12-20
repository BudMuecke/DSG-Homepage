import { Pool } from 'pg';

declare global {
  // eslint-disable-next-line no-var
  var _gsPool: Pool | undefined;
}

let cached: Pool | undefined;

/**
 * Read-only connection to the gameserver's squad-aar database.
 *
 * Built on first query, not at import time. `next build` evaluates every route
 * module while collecting page data, so throwing at module scope failed the whole
 * build on any deployment that leaves GAMESERVER_DB_URL unset — the homepage is
 * one of those, it never calls the AAR routes. Deployments that do use the sync
 * still get the same error, just on the first query instead of at build time.
 */
export default function gsPool(): Pool {
  const existing = cached ?? globalThis._gsPool;
  if (existing) return existing;

  const url = process.env.GAMESERVER_DB_URL;
  if (!url) throw new Error('GAMESERVER_DB_URL is not set');

  const pool = new Pool({ connectionString: url, max: 3 });
  cached = pool;
  if (process.env.NODE_ENV !== 'production') globalThis._gsPool = pool;
  return pool;
}
