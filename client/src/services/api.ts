import type { AuthApiResponse } from '@our-little-christmas/shared';

const envServerUrl = (process.env.EXPO_PUBLIC_SERVER_URL || '').replace(/\/$/, '');
const isRemoteHost =
  typeof window !== 'undefined' &&
  window.location.hostname !== 'localhost' &&
  window.location.hostname !== '127.0.0.1';

export const SERVER_URL =
  isRemoteHost && (!envServerUrl || envServerUrl.includes('localhost') || envServerUrl.includes('127.0.0.1'))
    ? 'https://christmas2026server.onrender.com'
    : envServerUrl || 'http://localhost:3001';

const TOKEN_STORAGE_KEY = 'olc_session_token';

export function getStoredToken(): string | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (typeof window === 'undefined') return;
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors (e.g., private browsing)
  }
}

export async function loginWithPasscode(passcode: string): Promise<AuthApiResponse> {
  const res = await fetch(`${SERVER_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  return (await res.json()) as AuthApiResponse;
}

export async function restoreSession(token: string): Promise<AuthApiResponse> {
  const res = await fetch(`${SERVER_URL}/api/auth/session`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ token }),
  });
  return (await res.json()) as AuthApiResponse;
}

export async function logoutSession(token: string): Promise<void> {
  await fetch(`${SERVER_URL}/api/auth/logout`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ token }),
  });
}
