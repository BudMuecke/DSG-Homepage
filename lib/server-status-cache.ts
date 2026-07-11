import type { AarServerStatusPayload } from './aar-types';

export interface LiveServerStatus extends AarServerStatusPayload {
  updatedAt: string | null;
}

let cache: LiveServerStatus = {
  currentMap: null,
  currentLayer: null,
  playerCount: 0,
  isLive: false,
  matchDuration: null,
  lastMatchEnd: null,
  updatedAt: null,
};

export function getServerStatus(): LiveServerStatus {
  return { ...cache };
}

export function setServerStatus(data: AarServerStatusPayload): void {
  cache = { ...data, updatedAt: new Date().toISOString() };
}
