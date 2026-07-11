import type { NextRequest } from 'next/server';
import pool from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(
  _req: NextRequest,
  ctx: RouteContext<'/api/aar/matches/[id]'>,
) {
  const { id } = await ctx.params;
  const matchId = parseInt(id, 10);

  if (isNaN(matchId)) {
    return Response.json({ error: 'Invalid match id' }, { status: 400 });
  }

  try {
    const { rows: matchRows } = await pool.query<{
      id: number; map: string | null; layer: string | null; gamemode: string | null;
      team1_name: string | null; team2_name: string | null;
      team1_tickets: number | null; team2_tickets: number | null;
      winner: number | null; duration_minutes: number | null;
      started_at: string | null; ended_at: string | null;
      player_count: number | null; is_seed: boolean;
    }>(
      `SELECT id, map, layer, gamemode, team1_name, team2_name,
              team1_tickets, team2_tickets, winner, duration_minutes,
              started_at, ended_at, player_count, is_seed
       FROM matches WHERE id = $1`,
      [matchId],
    );

    if (matchRows.length === 0) {
      return Response.json({ error: 'Not found' }, { status: 404 });
    }

    const { rows: playerRows } = await pool.query<{
      player_id: number; steam_id: string | null; name: string;
      team: number | null; squad_name: string | null; role: string | null;
      kills: number; deaths: number; revives: number; revived: number;
      teamkills: number; teamkilled: number; wounds: number; is_squad_leader: boolean;
    }>(
      `SELECT pms.player_id, p.steam_id, p.name,
              pms.team, pms.squad_name, pms.role,
              pms.kills, pms.deaths, pms.revives, pms.revived,
              pms.teamkills, pms.teamkilled, pms.wounds, pms.is_squad_leader
       FROM player_match_stats pms
       JOIN players p ON p.id = pms.player_id
       WHERE pms.match_id = $1
       ORDER BY pms.team ASC NULLS LAST, pms.kills DESC`,
      [matchId],
    );

    const m = matchRows[0];
    return Response.json({
      id:              m.id,
      map:             m.map,
      layer:           m.layer,
      gamemode:        m.gamemode,
      team1Name:       m.team1_name,
      team2Name:       m.team2_name,
      team1Tickets:    m.team1_tickets,
      team2Tickets:    m.team2_tickets,
      winner:          m.winner,
      durationMinutes: m.duration_minutes,
      startedAt:       m.started_at,
      endedAt:         m.ended_at,
      playerCount:     m.player_count,
      isSeed:          m.is_seed,
      players: playerRows.map((r) => ({
        playerId:      r.player_id,
        steamId:       r.steam_id,
        name:          r.name,
        team:          r.team,
        squadName:     r.squad_name,
        role:          r.role,
        kills:         r.kills,
        deaths:        r.deaths,
        revives:       r.revives,
        revived:       r.revived,
        teamkills:     r.teamkills,
        teamkilled:    r.teamkilled,
        wounds:        r.wounds,
        isSquadLeader: r.is_squad_leader,
      })),
    });
  } catch (err) {
    console.error('[aar/matches/[id]] query failed:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}
