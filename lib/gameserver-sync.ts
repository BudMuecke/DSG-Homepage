import pool from '@/lib/db';
import gsPool from '@/lib/gameserver-db';
import { processMatchPayload } from '@/lib/match-upsert';
import type { AarMatchEndPayload } from '@/lib/aar-types';

const BATCH_SIZE = 20;

export async function getLastSyncedId(serverId: string): Promise<number> {
  const { rows } = await pool.query<{ max: number | null }>(
    'SELECT MAX(game_server_match_id) AS max FROM matches WHERE server_id = $1 AND game_server_match_id IS NOT NULL',
    [serverId],
  );
  return rows[0]?.max ?? 0;
}

async function fetchMatchIds(lastId: number): Promise<number[]> {
  const { rows } = await gsPool().query<{ id: number }>(
    `SELECT id FROM matches WHERE id > $1 AND ended_at IS NOT NULL ORDER BY id ASC LIMIT $2`,
    [lastId, BATCH_SIZE],
  );
  return rows.map((r) => r.id);
}

async function fetchMatchPayload(matchId: number): Promise<AarMatchEndPayload> {
  const { rows: matchRows } = await gsPool().query<{
    id: number; server_id: string; map: string | null; layer: string | null;
    gamemode: string | null; team1_name: string | null; team2_name: string | null;
    team1_tickets: number | null; team2_tickets: number | null; winner: number | null;
    duration_minutes: number | null; started_at: string | null; ended_at: string | null;
    player_count: number | null; is_seed: boolean;
  }>(
    `SELECT id, server_id, map, layer, gamemode, team1_name, team2_name,
            team1_tickets, team2_tickets, winner, duration_minutes,
            started_at, ended_at, player_count, is_seed
     FROM matches WHERE id = $1`,
    [matchId],
  );
  const match = matchRows[0];
  if (!match) throw new Error(`Match ${matchId} not found on gameserver`);

  const { rows: playerRows } = await gsPool().query<{
    steam_id: string | null; eos_id: string | null; name: string;
    team: number | null; squad_name: string | null; role: string | null;
    kills: number; deaths: number; revives: number; revived: number;
    teamkills: number; teamkilled: number; wounds: number; is_squad_leader: boolean;
  }>(
    `SELECT p.steam_id, p.eos_id, p.name,
            pm.team, pm.squad_name, pm.role,
            pm.kills, pm.deaths, pm.revives, pm.revived,
            pm.teamkills, pm.teamkilled, pm.wounds, pm.is_squad_leader
     FROM player_matches pm JOIN players p ON p.id = pm.player_id
     WHERE pm.match_id = $1`,
    [matchId],
  );

  const { rows: killRows } = await gsPool().query<{
    attacker_steam_id: string | null; victim_steam_id: string | null;
    weapon: string | null; is_teamkill: boolean; timestamp: string | null;
  }>(
    `SELECT a.steam_id AS attacker_steam_id, v.steam_id AS victim_steam_id,
            ke.weapon, ke.is_teamkill, ke.timestamp
     FROM kill_events ke
     LEFT JOIN players a ON a.id = ke.attacker_id
     LEFT JOIN players v ON v.id = ke.victim_id
     WHERE ke.match_id = $1`,
    [matchId],
  );

  return {
    gameServerMatchId: match.id,
    serverId:          match.server_id,
    map:               match.map,
    layer:             match.layer,
    gamemode:          match.gamemode,
    team1Name:         match.team1_name,
    team2Name:         match.team2_name,
    team1Tickets:      match.team1_tickets,
    team2Tickets:      match.team2_tickets,
    winner:            match.winner,
    durationMinutes:   match.duration_minutes,
    startedAt:         match.started_at ? new Date(match.started_at).toISOString() : null,
    endedAt:           match.ended_at   ? new Date(match.ended_at).toISOString()   : null,
    isSeed:            match.is_seed ?? false,
    playerCount:       playerRows.length,
    players: playerRows.map((p) => ({
      steamId: p.steam_id, eosId: p.eos_id, name: p.name,
      team: p.team, squadName: p.squad_name, role: p.role,
      kills: p.kills, deaths: p.deaths, revives: p.revives, revived: p.revived,
      teamkills: p.teamkills, teamkilled: p.teamkilled, wounds: p.wounds,
      isSquadLeader: p.is_squad_leader,
    })),
    killEvents: killRows.map((ke) => ({
      attackerSteamId: ke.attacker_steam_id,
      victimSteamId:   ke.victim_steam_id,
      weapon:          ke.weapon,
      isTeamkill:      ke.is_teamkill,
      timestamp:       ke.timestamp ? new Date(ke.timestamp).toISOString() : null,
    })),
  };
}

export interface SyncResult {
  synced: number;
  skipped: number;
  lastId: number;
  processedUpTo: number | undefined;
}

export async function runSyncBatch(serverId: string): Promise<SyncResult> {
  const lastId   = await getLastSyncedId(serverId);
  const matchIds = await fetchMatchIds(lastId);

  let synced = 0;
  let skipped = 0;

  for (const id of matchIds) {
    try {
      const payload = await fetchMatchPayload(id);
      const result  = await processMatchPayload(payload);
      if (result.duplicate) skipped++; else synced++;
    } catch (err) {
      console.error(`[sync] match ${id} failed:`, err);
    }
  }

  return { synced, skipped, lastId, processedUpTo: matchIds.at(-1) };
}
