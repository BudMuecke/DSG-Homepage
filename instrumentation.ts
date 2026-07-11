export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  if (!process.env.GAMESERVER_DB_URL || !process.env.AAR_WEBHOOK_SECRET) return;

  const cron = await import('node-cron');
  const { runSyncBatch } = await import('@/lib/gameserver-sync');

  const serverId = process.env.GAMESERVER_SERVER_ID ?? 'unknown';

  async function runSync() {
    try {
      const { synced } = await runSyncBatch(serverId);
      if (synced > 0) console.log(`[sync] ${synced} new match(es) synced from gameserver`);
    } catch (err) {
      console.error('[sync] run failed:', err);
    }
  }

  cron.schedule('*/10 * * * *', runSync);
  console.log('[sync] Gameserver sync scheduled (every 10 min)');
}
