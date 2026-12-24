import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 3001),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:8081',
  passcodeHashHiu: (process.env.PASSCODE_HASH_HIU || '').trim(),
  passcodeHashBe: (process.env.PASSCODE_HASH_BE || '').trim(),
  sessionTtlMs: Number(process.env.SESSION_TTL_HOURS || 24) * 60 * 60 * 1000,
  authMaxFailedAttempts: Number(process.env.AUTH_MAX_FAILED_ATTEMPTS || 5),
  authWindowMs: Number(process.env.AUTH_WINDOW_SECONDS || 60) * 1000,
  supabaseUrl: (process.env.SUPABASE_URL || '').trim(),
  supabaseServiceRoleKey: (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim(),
} as const;
