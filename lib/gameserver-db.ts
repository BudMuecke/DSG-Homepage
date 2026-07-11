import { Pool } from 'pg';

declare global {
  // eslint-disable-next-line no-var
  var _gsPool: Pool | undefined;
}

function createPool(): Pool {
  const url = process.env.GAMESERVER_DB_URL;
  if (!url) throw new Error('GAMESERVER_DB_URL is not set');
  return new Pool({ connectionString: url, max: 3 });
}

const gsPool: Pool = globalThis._gsPool ?? createPool();
if (process.env.NODE_ENV !== 'production') globalThis._gsPool = gsPool;

export default gsPool;
