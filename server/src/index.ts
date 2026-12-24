import http from 'http';
import cors from 'cors';
import express from 'express';
import { Server } from 'socket.io';
import { ISLAND_CONFIG } from '@our-little-christmas/shared';
import { env } from './config/env';
import { LoginRateLimiter } from './auth/rateLimiter';
import { SessionStore } from './auth/sessionStore';
import { createAuthRouter } from './auth/router';
import { RoomManager } from './rooms/roomManager';
import { registerSocketHandlers, type GameIO } from './socket/registerHandlers';
import { loadSavedPositions, savePlayerPosition } from './database/supabase';

async function bootstrap() {
  const app = express();
  app.use(cors({ origin: env.clientOrigin, credentials: true }));
  app.use(express.json());

  const server = http.createServer(app);
  const io: GameIO = new Server(server, {
    cors: {
      origin: env.clientOrigin,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  const sessionStore = new SessionStore();
  const rateLimiter = new LoginRateLimiter();
  const roomManager = new RoomManager();

  const saved = await loadSavedPositions();
  roomManager.hydratePositions(saved);

  app.get('/health', (_req, res) => {
    res.json({ ok: true, service: 'our-little-christmas-server', timestamp: Date.now() });
  });

  app.use(
    '/api/auth',
    createAuthRouter({
      sessionStore,
      rateLimiter,
      onSessionRevoked: (_characterId, socketId) => {
        if (!socketId) return;
        const activeSocket = io.sockets.sockets.get(socketId);
        if (activeSocket) {
          activeSocket.emit('session:revoked', { message: 'Bạn đã đăng xuất.' });
          activeSocket.disconnect(true);
        }
      },
    }),
  );

  registerSocketHandlers(io, sessionStore, roomManager);

  // Authoritative simulation tick loop
  const tickMs = Math.round(1000 / ISLAND_CONFIG.tickRateHz);
  setInterval(() => {
    const changed = roomManager.step(tickMs / 1000);
    if (changed) {
      io.to('main-village').emit('room:state', roomManager.getSnapshot());
    }
  }, tickMs);

  // Periodic persistence to Supabase (if configured)
  setInterval(() => {
    for (const player of roomManager.getAllPlayers()) {
      if (player.online) {
        void savePlayerPosition(player);
      }
    }
  }, ISLAND_CONFIG.persistIntervalMs);

  server.listen(env.port, () => {
    console.info(`[server] Our Little Christmas đang chạy tại http://localhost:${env.port}`);
    if (!env.passcodeHashHiu || !env.passcodeHashBe) {
      console.warn(
        '[auth] Chưa cấu hình PASSCODE_HASH_HIU hoặc PASSCODE_HASH_BE trong server/.env. Dùng: npm run hash-passcode "<mat-ma>"',
      );
    }
  });
}

bootstrap().catch((err) => {
  console.error('[server] Lỗi khởi động:', err);
  process.exit(1);
});
