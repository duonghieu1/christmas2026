import type { Server } from 'socket.io';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  SocketAuthPayload,
} from '@our-little-christmas/shared';
import type { SessionStore } from '../auth/sessionStore';
import type { RoomManager } from '../rooms/roomManager';
import { savePlayerPosition } from '../database/supabase';

export type GameIO = Server<ClientToServerEvents, ServerToClientEvents>;

const PRIVATE_ROOM = 'main-village';

export function registerSocketHandlers(
  io: GameIO,
  sessionStore: SessionStore,
  roomManager: RoomManager,
): void {
  io.use((socket, next) => {
    const auth = (socket.handshake.auth || {}) as Partial<SocketAuthPayload>;
    if (!auth.token || typeof auth.token !== 'string') {
      next(new Error('MISSING_TOKEN'));
      return;
    }

    const session = sessionStore.getByToken(auth.token);
    if (!session) {
      next(new Error('INVALID_SESSION'));
      return;
    }

    socket.data.token = session.token;
    socket.data.characterId = session.characterId;
    socket.data.displayName = session.displayName;
    next();
  });

  io.on('connection', (socket) => {
    const token = socket.data.token as string;
    const characterId = socket.data.characterId as 'hiu' | 'be';
    const displayName = socket.data.displayName as string;

    // Close any stale socket bound to this session before binding the new one.
    const existing = sessionStore.getByToken(token);
    if (existing?.socketId && existing.socketId !== socket.id) {
      io.sockets.sockets.get(existing.socketId)?.disconnect(true);
    }

    sessionStore.bindSocket(token, socket.id);
    socket.join(PRIVATE_ROOM);
    roomManager.setOnline(characterId, true);

    socket.emit('room:snapshot', roomManager.getSnapshot());
    socket.to(PRIVATE_ROOM).emit('player:joined', { characterId, displayName });
    io.to(PRIVATE_ROOM).emit('room:state', roomManager.getSnapshot());

    socket.on('player:input', (input) => {
      if (!input || typeof input.x !== 'number' || typeof input.z !== 'number') return;
      if (!Number.isFinite(input.x) || !Number.isFinite(input.z)) return;
      roomManager.setInput(characterId, input);
    });

    socket.on('hug:request', () => {
      if (roomManager.isHugActive()) return;

      const result = roomManager.tryStartHug(characterId);
      if (!result.ok) {
        socket.emit('hug:blocked', result.blocked);
        return;
      }

      io.to(PRIVATE_ROOM).emit('hug:started', result.hug);
      io.to(PRIVATE_ROOM).emit('room:state', roomManager.getSnapshot());
    });

    const cancelInteraction = (reason: 'player_toggle' | 'escape') => {
      if (!roomManager.isHugActive()) return;
      const hugId = roomManager.endHug();
      io.to(PRIVATE_ROOM).emit('hug:ended', { hugId, reason });
      io.to(PRIVATE_ROOM).emit('room:state', roomManager.getSnapshot());
    };

    socket.on('hug:end', (reason) => cancelInteraction(reason === 'escape' ? 'escape' : 'player_toggle'));
    socket.on('interaction:cancel', () => cancelInteraction('escape'));

    socket.on('chat:send', (rawMessage) => {
      if (typeof rawMessage !== 'string') return;
      const message = rawMessage.trim().slice(0, 200);
      if (!message) return;

      io.to(PRIVATE_ROOM).emit('chat:message', {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        characterId,
        displayName,
        message,
        timestamp: Date.now(),
      });
    });

    socket.on('disconnect', () => {
      sessionStore.unbindSocket(token, socket.id);
      const endedReason = roomManager.setOnline(characterId, false);
      if (endedReason) {
        io.to(PRIVATE_ROOM).emit('hug:ended', { hugId: null, reason: endedReason });
      }
      socket.to(PRIVATE_ROOM).emit('player:left', {
        characterId,
        displayName,
        loggedOut: !sessionStore.getByToken(token),
      });
      io.to(PRIVATE_ROOM).emit('room:state', roomManager.getSnapshot());
      void savePlayerPosition(roomManager.getPlayer(characterId));
    });
  });
}
