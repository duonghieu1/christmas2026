import { io, type Socket } from 'socket.io-client';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from '@our-little-christmas/shared';
import { SERVER_URL } from './api';

export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let activeSocket: GameSocket | null = null;

export function connectGameSocket(token: string): GameSocket {
  if (activeSocket) {
    activeSocket.disconnect();
    activeSocket = null;
  }

  activeSocket = io(SERVER_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });
  return activeSocket;
}

export function getGameSocket(): GameSocket | null {
  return activeSocket;
}

export function disconnectGameSocket(): void {
  if (activeSocket) {
    activeSocket.disconnect();
    activeSocket = null;
  }
}
