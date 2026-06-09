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

export interface Clan {
  name: string;
  logoSrc: string;
  url: string;
  urlLabel: string;
}
