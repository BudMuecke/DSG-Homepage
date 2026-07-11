export interface AarPlayerPayload {
  steamId: string | null;
  eosId: string | null;
  name: string;
  team: number | null;
  kills: number;
  deaths: number;
  wounds: number;
  revives: number;
  revived: number;
  teamkills: number;
  teamkilled: number;
  squadName: string | null;
  role: string | null;
  isSquadLeader: boolean;
}

export interface AarKillEventPayload {
  attackerSteamId: string | null;
  victimSteamId: string | null;
  weapon: string | null;
  isTeamkill: boolean;
  timestamp: string | null;
}

export interface AarMatchEndPayload {
  gameServerMatchId?: number | null;
  serverId: string | null;
  map: string | null;
  layer: string | null;
  gamemode: string | null;
  team1Name: string | null;
  team2Name: string | null;
  team1Tickets: number | null;
  team2Tickets: number | null;
  winner: number | null;
  durationMinutes: number | null;
  startedAt: string | null;
  endedAt: string | null;
  isSeed: boolean;
  playerCount: number | null;
  players: AarPlayerPayload[];
  killEvents: AarKillEventPayload[];
}

export interface AarServerStatusPayload {
  currentMap: string | null;
  currentLayer: string | null;
  playerCount: number;
  isLive: boolean;
  matchDuration: number | null;
  lastMatchEnd: string | null;
}

export interface AarStatsResponse {
  totalMatches: number;
  totalKills: number;
  topMap: string | null;
  activePlayers: number;
}

export interface Season {
  id: number;
  name: string;
  startDate: string;
  endDate: string | null;
  snapshot: SeasonSnapshot | null;
}

export interface SeasonSnapshotEntry {
  steamId: string | null;
  name: string;
  value: number;
}

export interface SeasonSnapshot {
  topKills: SeasonSnapshotEntry[];
  topRevives: SeasonSnapshotEntry[];
  topWins: SeasonSnapshotEntry[];
  bestKD: SeasonSnapshotEntry[];
}

export interface BadgeEntry {
  key: string;
  name: string;
  description: string;
  category: string;
  awardedAt: string;
  seasonId: number | null;
}

export type LeaderboardCategory = 'kills' | 'deaths' | 'revives' | 'wounds' | 'kd' | 'matches';

export interface LeaderboardEntry {
  rank: number;
  playerId: number;
  steamId: string | null;
  name: string;
  totalMatches: number;
  totalKills: number;
  totalDeaths: number;
  totalRevives: number;
  totalWounds: number;
  totalTeamkills: number;
  totalWins: number;
  kd: number;
  winRate: number;
}

export interface LeaderboardResponse {
  category: LeaderboardCategory;
  season: string;
  total: number;
  entries: LeaderboardEntry[];
}

export interface MatchSummary {
  id: number;
  map: string | null;
  layer: string | null;
  gamemode: string | null;
  team1Name: string | null;
  team2Name: string | null;
  team1Tickets: number | null;
  team2Tickets: number | null;
  winner: number | null;
  durationMinutes: number | null;
  endedAt: string | null;
  playerCount: number | null;
  isSeed: boolean;
}

export interface MatchesResponse {
  total: number;
  matches: MatchSummary[];
}

export interface PlayerMatchStatDetail {
  playerId: number;
  steamId: string | null;
  name: string;
  team: number | null;
  squadName: string | null;
  role: string | null;
  kills: number;
  deaths: number;
  revives: number;
  revived: number;
  teamkills: number;
  teamkilled: number;
  wounds: number;
  isSquadLeader: boolean;
}

export interface MatchDetail extends MatchSummary {
  startedAt: string | null;
  players: PlayerMatchStatDetail[];
}

export interface MapStat {
  map: string;
  matchCount: number;
  avgDurationMinutes: number | null;
  team1WinRate: number;
  team2WinRate: number;
  drawRate: number;
}

export interface FactionStat {
  faction: string;
  matchCount: number;
  winRate: number;
  avgTickets: number | null;
}

export interface PlayerProfile {
  id: number;
  steamId: string | null;
  name: string;
  firstSeen: string;
  lastSeen: string;
  totalMatches: number;
  totalKills: number;
  totalDeaths: number;
  totalRevives: number;
  totalWounds: number;
  totalTeamkills: number;
  totalWins: number;
  totalSlMatches: number;
  totalSlWins: number;
  kd: number;
  winRate: number;
  slWinRate: number;
  bestMap: string | null;
  currentWinStreak: number;
  bestWinStreak: number;
  badges: BadgeEntry[];
}

export interface CompareResponse {
  playerA: PlayerProfile;
  playerB: PlayerProfile;
  h2h: {
    aKilledB: number;
    bKilledA: number;
    commonMatches: number;
    aWinsInCommon: number;
    bWinsInCommon: number;
  };
}

export interface PlayerMatchHistoryEntry {
  matchId: number;
  map: string | null;
  layer: string | null;
  winner: number | null;
  team: number | null;
  kills: number;
  deaths: number;
  revives: number;
  wounds: number;
  teamkills: number;
  isSquadLeader: boolean;
  durationMinutes: number | null;
  endedAt: string | null;
}

export interface PlayerMatchHistoryResponse {
  total: number;
  matches: PlayerMatchHistoryEntry[];
}

export interface WeaponStat {
  weapon: string;
  kills: number;
}

export interface RivalEntry {
  playerId: number;
  steamId: string | null;
  name: string;
  kills: number;
}

export interface RivalsResponse {
  nemesis: RivalEntry | null;
  favoriteVictim: RivalEntry | null;
}

export interface PlayerSearchResult {
  id: number;
  steamId: string | null;
  name: string;
  totalMatches: number;
}

export interface CommunityStats {
  totalMatches: number;
  totalKills: number;
  totalRevives: number;
  totalPlayers: number;
  totalHoursPlayed: number;
  avgPlayersPerMatch: number;
}

export interface HallOfShameEntry {
  playerId: number;
  steamId: string | null;
  name: string;
  totalTeamkills: number;
  totalMatches: number;
  tkPerMatch: number;
}

export interface CommunityResponse {
  stats: CommunityStats;
  hallOfShame: HallOfShameEntry[];
}

export interface ActivityHeatmap {
  byHour: number[];
  byDow: number[];
  history: Array<{ date: string; avg: number }>;
}

export interface RivalryPair {
  playerA: { id: number; steamId: string | null; name: string };
  playerB: { id: number; steamId: string | null; name: string };
  aKilledB: number;
  bKilledA: number;
  total: number;
}
