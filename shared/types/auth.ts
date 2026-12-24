export type CharacterId = 'hiu' | 'be';

export type AuthErrorCode =
  | 'INVALID_PASSCODE'
  | 'RATE_LIMITED'
  | 'SESSION_ACTIVE'
  | 'INVALID_SESSION'
  | 'SERVER_ERROR';

export interface LoginRequest {
  passcode: string;
}

export interface SessionInfo {
  token: string;
  characterId: CharacterId;
  displayName: string;
  expiresAt: number;
}

export interface LoginResponse {
  ok: true;
  session: SessionInfo;
}

export interface AuthErrorResponse {
  ok: false;
  code: AuthErrorCode;
  message: string;
  retryAfterSeconds?: number;
}

export type AuthApiResponse = LoginResponse | AuthErrorResponse;
