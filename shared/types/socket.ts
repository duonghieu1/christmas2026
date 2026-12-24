import type { CharacterId } from './auth';
import type { MovementInput, PlayerState } from './player';
import type { HugBlockedPayload, HugEndReason, HugState } from './interaction';

export interface RoomSnapshot {
  roomId: string;
  players: Record<CharacterId, PlayerState>;
  hug: HugState;
  serverTime: number;
}

export interface ServerNotice {
  type: 'info' | 'warning';
  message: string;
}

export interface ChatMessage {
  id: string;
  characterId: CharacterId;
  displayName: string;
  message: string;
  timestamp: number;
}

export interface ClientToServerEvents {
  'player:input': (input: MovementInput) => void;
  'hug:request': () => void;
  'hug:end': (reason?: Extract<HugEndReason, 'player_toggle' | 'escape'>) => void;
  'interaction:cancel': () => void;
  'chat:send': (message: string) => void;
}

export interface ServerToClientEvents {
  'room:snapshot': (snapshot: RoomSnapshot) => void;
  'room:state': (snapshot: RoomSnapshot) => void;
  'player:joined': (payload: { characterId: CharacterId; displayName: string }) => void;
  'player:left': (payload: { characterId: CharacterId; displayName: string; loggedOut: boolean }) => void;
  'hug:started': (hug: HugState) => void;
  'hug:ended': (payload: { hugId: string | null; reason: HugEndReason }) => void;
  'hug:blocked': (payload: HugBlockedPayload) => void;
  'chat:message': (payload: ChatMessage) => void;
  'session:revoked': (payload: { message: string }) => void;
  'server:notice': (notice: ServerNotice) => void;
}

export interface SocketAuthPayload {
  token: string;
}
