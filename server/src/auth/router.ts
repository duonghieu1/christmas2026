import { Router } from 'express';
import type { AuthApiResponse, LoginRequest } from '@our-little-christmas/shared';
import { resolveCharacterByPasscode } from './passcode';
import { LoginRateLimiter } from './rateLimiter';
import type { SessionStore } from './sessionStore';

export interface AuthRouterOptions {
  sessionStore: SessionStore;
  rateLimiter: LoginRateLimiter;
  onSessionRevoked: (characterId: 'hiu' | 'be', socketId: string | null) => void;
}

export function createAuthRouter({
  sessionStore,
  rateLimiter,
  onSessionRevoked,
}: AuthRouterOptions): Router {
  const router = Router();

  router.post('/login', (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const limit = rateLimiter.check(clientIp);
    if (!limit.allowed) {
      const payload: AuthApiResponse = {
        ok: false,
        code: 'RATE_LIMITED',
        message: `Thử sai quá nhiều lần. Vui lòng chờ ${limit.retryAfterSeconds} giây.`,
        retryAfterSeconds: limit.retryAfterSeconds,
      };
      res.status(429).json(payload);
      return;
    }

    const body = (req.body || {}) as Partial<LoginRequest>;
    const passcode = typeof body.passcode === 'string' ? body.passcode : '';
    const characterId = resolveCharacterByPasscode(passcode);

    if (!characterId) {
      rateLimiter.recordFailure(clientIp);
      const payload: AuthApiResponse = {
        ok: false,
        code: 'INVALID_PASSCODE',
        message: 'Mật mã không đúng. Thử lại nhé.',
      };
      res.status(401).json(payload);
      return;
    }

    const session = sessionStore.createSession(characterId);
    if (!session) {
      const payload: AuthApiResponse = {
        ok: false,
        code: 'SESSION_ACTIVE',
        message: 'Nhân vật này đang có một phiên hoạt động khác.',
      };
      res.status(409).json(payload);
      return;
    }

    rateLimiter.clear(clientIp);
    const payload: AuthApiResponse = {
      ok: true,
      session: {
        token: session.token,
        characterId: session.characterId,
        displayName: session.displayName,
        expiresAt: session.expiresAt,
      },
    };
    res.json(payload);
  });

  router.post('/session', (req, res) => {
    const token = extractBearerToken(req.headers.authorization) || req.body?.token;
    if (typeof token !== 'string' || !token) {
      const payload: AuthApiResponse = {
        ok: false,
        code: 'INVALID_SESSION',
        message: 'Phiên đăng nhập không hợp lệ.',
      };
      res.status(401).json(payload);
      return;
    }

    const session = sessionStore.getByToken(token);
    if (!session) {
      const payload: AuthApiResponse = {
        ok: false,
        code: 'INVALID_SESSION',
        message: 'Phiên đăng nhập đã hết hạn.',
      };
      res.status(401).json(payload);
      return;
    }

    const payload: AuthApiResponse = {
      ok: true,
      session: {
        token: session.token,
        characterId: session.characterId,
        displayName: session.displayName,
        expiresAt: session.expiresAt,
      },
    };
    res.json(payload);
  });

  router.post('/logout', (req, res) => {
    const token = extractBearerToken(req.headers.authorization) || req.body?.token;
    if (typeof token === 'string' && token) {
      const revoked = sessionStore.revoke(token);
      if (revoked) {
        onSessionRevoked(revoked.characterId, revoked.socketId);
      }
    }
    res.json({ ok: true });
  });

  return router;
}

function extractBearerToken(header?: string): string | null {
  if (!header) return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}
