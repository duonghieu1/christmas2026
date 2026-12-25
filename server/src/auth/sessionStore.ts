import { randomUUID } from 'crypto';
import type { CharacterId, SessionInfo } from '@our-little-christmas/shared';
import { CHARACTER_SPAWNS } from '@our-little-christmas/shared';
import { env } from '../config/env';

export interface ActiveSession extends SessionInfo {
  socketId: string | null;
}

/**
 * Keeps exactly one active session per character.
 * Rejects duplicate logins when an unexpired session already exists.
 */
export class SessionStore {
  private readonly byToken = new Map<string, ActiveSession>();
  private readonly tokenByCharacter = new Map<CharacterId, string>();

  private cleanupExpired(): void {
    const now = Date.now();
    for (const [token, session] of this.byToken.entries()) {
      if (session.expiresAt <= now) {
        this.byToken.delete(token);
        if (this.tokenByCharacter.get(session.characterId) === token) {
          this.tokenByCharacter.delete(session.characterId);
        }
      }
    }
  }

  createSession(characterId: CharacterId): ActiveSession {
    this.cleanupExpired();
    const existingToken = this.tokenByCharacter.get(characterId);
    if (existingToken) {
      this.byToken.delete(existingToken);
      this.tokenByCharacter.delete(characterId);
    }

    const token = randomUUID();
    const session: ActiveSession = {
      token,
      characterId,
      displayName: CHARACTER_SPAWNS[characterId].displayName,
      expiresAt: Date.now() + env.sessionTtlMs,
      socketId: null,
    };

    this.byToken.set(token, session);
    this.tokenByCharacter.set(characterId, token);
    return session;
  }

  getByToken(token: string): ActiveSession | null {
    this.cleanupExpired();
    return this.byToken.get(token) ?? null;
  }

  bindSocket(token: string, socketId: string): ActiveSession | null {
    const session = this.getByToken(token);
    if (!session) return null;
    session.socketId = socketId;
    return session;
  }

  unbindSocket(token: string, socketId: string): void {
    const session = this.byToken.get(token);
    if (session && session.socketId === socketId) {
      session.socketId = null;
    }
  }

  revoke(token: string): ActiveSession | null {
    const session = this.byToken.get(token);
    if (!session) return null;

    this.byToken.delete(token);
    if (this.tokenByCharacter.get(session.characterId) === token) {
      this.tokenByCharacter.delete(session.characterId);
    }
    return session;
  }
}
