import { randomBytes, scryptSync, timingSafeEqual } from 'crypto';
import type { CharacterId } from '@our-little-christmas/shared';
import { env } from '../config/env';

const KEY_LENGTH = 64;

/** Formats a scrypt hash as `saltHex:derivedKeyHex`. */
export function hashPasscode(passcode: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(passcode, salt, KEY_LENGTH).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasscode(passcode: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;

  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;

  const expected = Buffer.from(keyHex, 'hex');
  const actual = scryptSync(passcode, salt, expected.length);
  if (actual.length !== expected.length) return false;

  return timingSafeEqual(actual, expected);
}

/** Matches a raw passcode against configured hashed passcodes for Híu and Bé. */
export function resolveCharacterByPasscode(passcode: string): CharacterId | null {
  const trimmed = passcode.trim();
  if (!trimmed) return null;

  if (env.passcodeHashHiu && verifyPasscode(trimmed, env.passcodeHashHiu)) {
    return 'hiu';
  }
  if (env.passcodeHashBe && verifyPasscode(trimmed, env.passcodeHashBe)) {
    return 'be';
  }
  return null;
}
