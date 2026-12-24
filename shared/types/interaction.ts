import type { CharacterId } from './auth';

export const HUG_MAX_DISTANCE = 1.8;
export const HUG_PAIR_SPACING = 0.81;

export type HugEndReason = 'player_toggle' | 'escape' | 'disconnect' | 'blocked';

export interface HugState {
  active: boolean;
  hugId: string | null;
  participants: CharacterId[];
  startedAt: number | null;
  center: { x: number; z: number } | null;
}

export interface HugBlockedPayload {
  reason: 'too_far' | 'obstacle' | 'partner_offline' | 'no_space' | 'already_active';
  message: string;
}
