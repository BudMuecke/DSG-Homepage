import type { PoolClient } from 'pg';
import pool from '@/lib/db';
import type { AarMatchEndPayload, AarPlayerPayload } from '@/lib/aar-types';

export function toInt(v: unknown): number {
  return typeof v === 'number' ? Math.floor(v) : 0;
}

export async function processMatchPayload(
  payload: AarMatchEndPayload,
): Promise<{ matchId: number; duplicate: boolean }> {
  if (!Array.isArray(payload.players)) throw new Error('players must be an array');

  const client = await pool.connect();
  try {
    if (payload.gameServerMatchId != null && payload.serverId != null) {
      const { rows: existing } = await client.query<{ id: number }>(
        'SELECT id FROM matches WHERE server_id = $1 AND game_server_match_id = $2',
        [payload.serverId, payload.gameServerMatchId],
      );
      if (existing.length > 0) {
        return { matchId: existing[0].id, duplicate: true };
      }
    }

    await client.query('BEGIN');

    const steamIdToDbId = new Map<string, number>();
    for (const p of payload.players) {
      if (!p.steamId) continue;
      const { rows } = await client.query<{ id: number }>(
        `INSERT INTO players (steam_id, eos_id, name, last_seen)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT (steam_id) DO UPDATE SET
           name      = EXCLUDED.name,
           eos_id    = COALESCE(EXCLUDED.eos_id, players.eos_id),
           last_seen = NOW()
         RETURNING id`,
        [p.steamId, p.eosId ?? null, p.name],
      );
      steamIdToDbId.set(p.steamId, rows[0].id);
    }

    const { rows: matchRows } = await client.query<{ id: number }>(
      `INSERT INTO matches
         (server_id, map, layer, gamemode, team1_name, team2_name,
          team1_tickets, team2_tickets, winner, duration_minutes,
          started_at, ended_at, player_count, is_seed, season_id, game_server_match_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
       RETURNING id`,
      [
        payload.serverId ?? null,
        payload.map ?? null,
        payload.layer ?? null,
        payload.gamemode ?? null,
        payload.team1Name ?? null,
        payload.team2Name ?? null,
        payload.team1Tickets ?? null,
        payload.team2Tickets ?? null,
        payload.winner ?? null,
        payload.durationMinutes ?? null,
        payload.startedAt ?? null,
        payload.endedAt ?? null,
        payload.playerCount ?? null,
        payload.isSeed ?? false,
        null,
        payload.gameServerMatchId ?? null,
      ],
    );
    const matchId = matchRows[0].id;

    const statPlayers = payload.players.filter((p) => p.steamId && steamIdToDbId.has(p.steamId));

    if (statPlayers.length > 0) {
      const playerIds = statPlayers.map((p) => steamIdToDbId.get(p.steamId!)!);
      await client.query(
        `INSERT INTO player_match_stats
           (match_id, player_id, team, squad_name, role,
            kills, deaths, revives, revived, teamkills, teamkilled, wounds, is_squad_leader)
         SELECT $1, player_id, team, squad_name, role,
                kills, deaths, revives, revived, teamkills, teamkilled, wounds, is_squad_leader
         FROM unnest(
           $2::int[], $3::int[], $4::text[], $5::text[],
           $6::int[], $7::int[], $8::int[], $9::int[],
           $10::int[], $11::int[], $12::int[], $13::bool[]
         ) AS t(player_id, team, squad_name, role,
                kills, deaths, revives, revived, teamkills, teamkilled, wounds, is_squad_leader)`,
        [
          matchId,
          playerIds,
          statPlayers.map((p) => p.team ?? null),
          statPlayers.map((p) => p.squadName ?? null),
          statPlayers.map((p) => p.role ?? null),
          statPlayers.map((p) => toInt(p.kills)),
          statPlayers.map((p) => toInt(p.deaths)),
          statPlayers.map((p) => toInt(p.revives)),
          statPlayers.map((p) => toInt(p.revived)),
          statPlayers.map((p) => toInt(p.teamkills)),
          statPlayers.map((p) => toInt(p.teamkilled)),
          statPlayers.map((p) => toInt(p.wounds)),
          statPlayers.map((p) => p.isSquadLeader ?? false),
        ],
      );
    }

    const killEvents = (payload.killEvents ?? []).filter(
      (ke) => ke.attackerSteamId || ke.victimSteamId,
    );
    if (killEvents.length > 0) {
      await client.query(
        `INSERT INTO kill_events (match_id, attacker_id, victim_id, weapon, is_teamkill, timestamp)
         SELECT $1, attacker_id, victim_id, weapon, is_teamkill, ts
         FROM unnest($2::int[], $3::int[], $4::text[], $5::bool[], $6::timestamptz[])
         AS t(attacker_id, victim_id, weapon, is_teamkill, ts)`,
        [
          matchId,
          killEvents.map((ke) =>
            ke.attackerSteamId ? (steamIdToDbId.get(ke.attackerSteamId) ?? null) : null,
          ),
          killEvents.map((ke) =>
            ke.victimSteamId ? (steamIdToDbId.get(ke.victimSteamId) ?? null) : null,
          ),
          killEvents.map((ke) => ke.weapon ?? null),
          killEvents.map((ke) => ke.isTeamkill ?? false),
          killEvents.map((ke) => ke.timestamp ?? null),
        ],
      );
    }

    for (const p of statPlayers) {
      const dbId = steamIdToDbId.get(p.steamId!)!;
      const won = payload.winner != null && p.team === payload.winner ? 1 : 0;
      const slMatch = p.isSquadLeader ? 1 : 0;
      const slWin = p.isSquadLeader && won === 1 ? 1 : 0;
      await client.query(
        `UPDATE players SET
           total_matches    = total_matches    + 1,
           total_kills      = total_kills      + $2,
           total_deaths     = total_deaths     + $3,
           total_revives    = total_revives    + $4,
           total_wounds     = total_wounds     + $5,
           total_teamkills  = total_teamkills  + $6,
           total_wins       = total_wins       + $7,
           total_sl_matches = total_sl_matches + $8,
           total_sl_wins    = total_sl_wins    + $9
         WHERE id = $1`,
        [dbId, toInt(p.kills), toInt(p.deaths), toInt(p.revives), toInt(p.wounds),
         toInt(p.teamkills), won, slMatch, slWin],
      );
    }

    await awardBadges(client, matchId, statPlayers, steamIdToDbId, payload);

    await client.query('COMMIT');
    return { matchId, duplicate: false };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function awardBadges(
  client: PoolClient,
  matchId: number,
  players: AarPlayerPayload[],
  steamIdToDbId: Map<string, number>,
  payload: AarMatchEndPayload,
) {
  if (players.length === 0) return;

  const playerIds = players.map((p) => steamIdToDbId.get(p.steamId!)!);

  const milestones: Array<{ col: string; thresholds: number[]; prefix: string }> = [
    { col: 'total_kills',   thresholds: [100, 500, 1000, 2500, 5000], prefix: 'kills' },
    { col: 'total_revives', thresholds: [50, 200, 500, 1000],         prefix: 'revives' },
    { col: 'total_matches', thresholds: [10, 50, 100, 250],           prefix: 'matches' },
    { col: 'total_wins',    thresholds: [10, 50, 100],                prefix: 'wins' },
    { col: 'total_sl_wins', thresholds: [10, 50],                     prefix: 'sl_wins' },
  ];

  const { rows: totals } = await client.query<Record<string, number>>(
    `SELECT id, total_kills, total_revives, total_matches, total_wins, total_sl_wins
     FROM players WHERE id = ANY($1)`,
    [playerIds],
  );

  for (const row of totals) {
    for (const { col, thresholds, prefix } of milestones) {
      for (const n of thresholds) {
        if (row[col] >= n) {
          await client.query(
            `INSERT INTO player_badges (player_id, badge_id)
             SELECT $1, b.id FROM badges b WHERE b.key = $2
             AND NOT EXISTS (
               SELECT 1 FROM player_badges pb
               WHERE pb.player_id = $1 AND pb.badge_id = b.id AND pb.season_id IS NULL
             )`,
            [row.id, `${prefix}_${n}`],
          );
        }
      }
    }
  }

  const playerMap = new Map(players.map((p) => [steamIdToDbId.get(p.steamId!)!, p]));

  for (const [dbId, p] of playerMap) {
    if (toInt(p.revives) >= 10) {
      await client.query(
        `INSERT INTO player_badges (player_id, badge_id)
         SELECT $1, b.id FROM badges b WHERE b.key = 'feldmediziner'
         AND NOT EXISTS (SELECT 1 FROM player_badges pb WHERE pb.player_id = $1 AND pb.badge_id = b.id AND pb.season_id IS NULL)`,
        [dbId],
      );
    }
    if (toInt(p.kills) >= 10 && toInt(p.deaths) === 0) {
      await client.query(
        `INSERT INTO player_badges (player_id, badge_id)
         SELECT $1, b.id FROM badges b WHERE b.key = 'unverwundbar'
         AND NOT EXISTS (SELECT 1 FROM player_badges pb WHERE pb.player_id = $1 AND pb.badge_id = b.id AND pb.season_id IS NULL)`,
        [dbId],
      );
    }
    if (toInt(p.teamkills) >= 5) {
      await client.query(
        `INSERT INTO player_badges (player_id, badge_id)
         SELECT $1, b.id FROM badges b WHERE b.key = 'freundliches_feuer'
         AND NOT EXISTS (SELECT 1 FROM player_badges pb WHERE pb.player_id = $1 AND pb.badge_id = b.id AND pb.season_id IS NULL)`,
        [dbId],
      );
    }
  }

  const { rows: fb } = await client.query<{ attacker_id: number }>(
    `SELECT attacker_id FROM kill_events
     WHERE match_id = $1 AND is_teamkill = false AND attacker_id IS NOT NULL
     ORDER BY timestamp ASC, id ASC LIMIT 1`,
    [matchId],
  );
  if (fb.length > 0) {
    await client.query(
      `INSERT INTO player_badges (player_id, badge_id)
       SELECT $1, b.id FROM badges b WHERE b.key = 'erster_tropfen_blut'
       AND NOT EXISTS (SELECT 1 FROM player_badges pb WHERE pb.player_id = $1 AND pb.badge_id = b.id AND pb.season_id IS NULL)`,
      [fb[0].attacker_id],
    );
  }

  void payload;
}
