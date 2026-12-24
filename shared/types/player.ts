import type { CharacterId } from './auth';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface MovementInput {
  /** Normalized screen-relative horizontal direction (-1..1). */
  x: number;
  /** Normalized screen-relative vertical direction (-1..1), where +1 is down / toward camera. */
  z: number;
}

export type AnimationState = 'idle' | 'walk' | 'hug';

export interface PlayerState {
  characterId: CharacterId;
  displayName: string;
  online: boolean;
  position: Vec3;
  rotationY: number;
  animation: AnimationState;
  locked: boolean;
  updatedAt: number;
}

export interface CharacterPreset {
  id: CharacterId;
  displayName: string;
  spawnPosition: Vec3;
  spawnRotationY: number;
  description: string;
}
