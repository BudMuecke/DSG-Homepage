export interface ServerStatus {
  id: string;
  name: string;
  players: number;
  maxPlayers: number;
  map: string | null;
  online: boolean;
  address: string | null;
}

export interface DiscordEvent {
  id: string;
  name: string;
  description: string | null;
  scheduledStartTime: string;
  scheduledEndTime: string | null;
  entityType: number;
  status: number;
  url: string;
  userCount?: number;
}

export interface ClanCount {
  name: string;
  count: number;
}

export interface DiscordGuild {
  id: string;
  name: string;
  iconUrl: string | null;
  memberCount: number;
  onlineCount: number;
  totalClanMembers: number | null;
  clanCounts: ClanCount[] | null;
}

export interface Clan {
  name: string;
  logoSrc: string;
  url: string;
  urlLabel: string;
}
