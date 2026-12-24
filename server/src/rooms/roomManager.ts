import { randomUUID } from 'crypto';
import type {
  CharacterId,
  HugBlockedPayload,
  HugEndReason,
  HugState,
  MovementInput,
  PlayerState,
  RoomSnapshot,
} from '@our-little-christmas/shared';
import {
  CHARACTER_SPAWNS,
  HUG_MAX_DISTANCE,
  HUG_PAIR_SPACING,
  ISLAND_CONFIG,
  WORLD_OBSTACLES,
  isHugPathBlocked,
} from '@our-little-christmas/shared';

const ROOM_ID = 'our-little-christmas-private-room';

export class RoomManager {
  private readonly players: Record<CharacterId, PlayerState>;
  private readonly inputs: Record<CharacterId, MovementInput> = {
    hiu: { x: 0, z: 0 },
    be: { x: 0, z: 0 },
  };
  private hug: HugState = {
    active: false,
    hugId: null,
    participants: [],
    startedAt: null,
    center: null,
  };

  constructor() {
    const now = Date.now();
    this.players = {
      hiu: this.createInitialPlayer('hiu', now),
      be: this.createInitialPlayer('be', now),
    };
  }

  private createInitialPlayer(characterId: CharacterId, now: number): PlayerState {
    const spawn = CHARACTER_SPAWNS[characterId];
    return {
      characterId,
      displayName: spawn.displayName,
      online: false,
      position: { x: spawn.x, y: spawn.y, z: spawn.z },
      rotationY: spawn.rotationY,
      animation: 'idle',
      locked: false,
      updatedAt: now,
    };
  }

  hydratePositions(
    saved: Partial<Record<CharacterId, { x: number; y: number; z: number; rotationY: number }>>,
  ): void {
    for (const id of ['hiu', 'be'] as const) {
      const pos = saved[id];
      if (!pos) continue;
      const clamped = this.clampPosition(pos.x, pos.z);
      this.players[id].position = { x: clamped.x, y: pos.y, z: clamped.z };
      this.players[id].rotationY = pos.rotationY;
    }
  }

  getPlayer(characterId: CharacterId): PlayerState {
    return this.players[characterId];
  }

  getAllPlayers(): PlayerState[] {
    return [this.players.hiu, this.players.be];
  }

  setOnline(characterId: CharacterId, online: boolean): HugEndReason | null {
    const player = this.players[characterId];
    player.online = online;
    player.updatedAt = Date.now();

    if (!online) {
      this.inputs[characterId] = { x: 0, z: 0 };
      player.animation = 'idle';
      player.locked = false;

      if (this.hug.active && this.hug.participants.includes(characterId)) {
        this.clearHug();
        return 'disconnect';
      }
    }
    return null;
  }

  setInput(characterId: CharacterId, input: MovementInput): void {
    const mag = Math.hypot(input.x, input.z);
    if (mag > 1) {
      this.inputs[characterId] = { x: input.x / mag, z: input.z / mag };
    } else if (mag < 0.01) {
      this.inputs[characterId] = { x: 0, z: 0 };
    } else {
      this.inputs[characterId] = { x: input.x, z: input.z };
    }
  }

  step(dtSeconds: number): boolean {
    let changed = false;
    const now = Date.now();

    for (const id of ['hiu', 'be'] as const) {
      const player = this.players[id];
      if (!player.online || player.locked) continue;

      const input = this.inputs[id];
      const mag = Math.hypot(input.x, input.z);
      if (mag < 0.01) {
        if (player.animation !== 'idle') {
          player.animation = 'idle';
          player.updatedAt = now;
          changed = true;
        }
        continue;
      }

      const nextX = player.position.x + input.x * ISLAND_CONFIG.moveSpeed * dtSeconds;
      const nextZ = player.position.z + input.z * ISLAND_CONFIG.moveSpeed * dtSeconds;
      const resolved = this.clampPosition(nextX, nextZ);

      player.position.x = resolved.x;
      player.position.z = resolved.z;
      player.rotationY = Math.atan2(input.x, input.z);
      player.animation = 'walk';
      player.updatedAt = now;
      changed = true;
    }

    return changed;
  }

  tryStartHug(
    requesterId: CharacterId,
  ): { ok: true; hug: HugState } | { ok: false; blocked: HugBlockedPayload } {
    if (this.hug.active) {
      return {
        ok: false,
        blocked: {
          reason: 'already_active',
          message: 'Hai người đang ôm nhau rồi.',
        },
      };
    }

    const otherId: CharacterId = requesterId === 'hiu' ? 'be' : 'hiu';
    const a = this.players[requesterId];
    const b = this.players[otherId];

    if (!a.online || !b.online) {
      return {
        ok: false,
        blocked: {
          reason: 'partner_offline',
          message: 'Cần cả hai cùng online để ôm nhau.',
        },
      };
    }

    const dx = b.position.x - a.position.x;
    const dz = b.position.z - a.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist > HUG_MAX_DISTANCE) {
      return {
        ok: false,
        blocked: {
          reason: 'too_far',
          message: 'Hãy tiến lại gần hơn một chút để ôm nhau.',
        },
      };
    }

    if (isHugPathBlocked(a.position, b.position)) {
      return {
        ok: false,
        blocked: {
          reason: 'obstacle',
          message: 'Có vật cản ở giữa. Hãy bước ra khoảng trống phía trước cây thông.',
        },
      };
    }

    // Align both players facing each other around their midpoint.
    const midX = (a.position.x + b.position.x) / 2;
    const midZ = (a.position.z + b.position.z) / 2;
    const dirX = dist > 0.001 ? dx / dist : 1;
    const dirZ = dist > 0.001 ? dz / dist : 0;
    const halfSpacing = HUG_PAIR_SPACING / 2;

    const targetAX = midX - dirX * halfSpacing;
    const targetAZ = midZ - dirZ * halfSpacing;
    const targetBX = midX + dirX * halfSpacing;
    const targetBZ = midZ + dirZ * halfSpacing;

    if (!this.isPointClear(targetAX, targetAZ) || !this.isPointClear(targetBX, targetBZ)) {
      return {
        ok: false,
        blocked: {
          reason: 'no_space',
          message: 'Chưa đủ chỗ để ôm. Hai người bước ra khoảng trống nhé.',
        },
      };
    }

    const now = Date.now();
    a.position.x = targetAX;
    a.position.z = targetAZ;
    a.rotationY = Math.atan2(dirX, dirZ);
    a.animation = 'hug';
    a.locked = true;
    a.updatedAt = now;

    b.position.x = targetBX;
    b.position.z = targetBZ;
    b.rotationY = Math.atan2(-dirX, -dirZ);
    b.animation = 'hug';
    b.locked = true;
    b.updatedAt = now;

    this.inputs.hiu = { x: 0, z: 0 };
    this.inputs.be = { x: 0, z: 0 };

    this.hug = {
      active: true,
      hugId: randomUUID(),
      participants: ['hiu', 'be'],
      startedAt: now,
      center: { x: midX, z: midZ },
    };

    return { ok: true, hug: { ...this.hug, participants: [...this.hug.participants] } };
  }

  endHug(): string | null {
    if (!this.hug.active) return null;
    const hugId = this.hug.hugId;
    this.clearHug();
    return hugId;
  }

  isHugActive(): boolean {
    return this.hug.active;
  }

  private clearHug(): void {
    const now = Date.now();
    this.hug = {
      active: false,
      hugId: null,
      participants: [],
      startedAt: null,
      center: null,
    };

    for (const id of ['hiu', 'be'] as const) {
      const player = this.players[id];
      player.locked = false;
      player.animation = 'idle';
      player.updatedAt = now;
    }
  }

  getSnapshot(): RoomSnapshot {
    return {
      roomId: ROOM_ID,
      players: {
        hiu: { ...this.players.hiu, position: { ...this.players.hiu.position } },
        be: { ...this.players.be, position: { ...this.players.be.position } },
      },
      hug: {
        ...this.hug,
        participants: [...this.hug.participants],
        center: this.hug.center ? { ...this.hug.center } : null,
      },
      serverTime: Date.now(),
    };
  }

  private clampPosition(x: number, z: number): { x: number; z: number } {
    let rx = x;
    let rz = z;

    // Push out of static obstacles
    for (const obs of WORLD_OBSTACLES) {
      const minDist = obs.radius + ISLAND_CONFIG.playerRadius;
      const dx = rx - obs.x;
      const dz = rz - obs.z;
      const dist = Math.hypot(dx, dz);
      if (dist < minDist) {
        const nx = dist > 0.0001 ? dx / dist : 0;
        const nz = dist > 0.0001 ? dz / dist : 1;
        rx = obs.x + nx * minDist;
        rz = obs.z + nz * minDist;
      }
    }

    // Clamp inside island boundary
    const maxRadius = ISLAND_CONFIG.radius - ISLAND_CONFIG.playerRadius;
    const distFromCenter = Math.hypot(rx, rz);
    if (distFromCenter > maxRadius) {
      rx = (rx / distFromCenter) * maxRadius;
      rz = (rz / distFromCenter) * maxRadius;
    }

    return { x: rx, z: rz };
  }

  private isPointClear(x: number, z: number): boolean {
    const maxRadius = ISLAND_CONFIG.radius - ISLAND_CONFIG.playerRadius;
    if (Math.hypot(x, z) > maxRadius) return false;

    for (const obs of WORLD_OBSTACLES) {
      const minDist = obs.radius + ISLAND_CONFIG.playerRadius * 0.7;
      if (Math.hypot(x - obs.x, z - obs.z) < minDist) return false;
    }
    return true;
  }
}
