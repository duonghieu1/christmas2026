import type { CharacterId } from './auth';

/** Palette defined in the Our Little Christmas design spec. */
export const COLORS = {
  nightBlue: '#16243E',
  pineGreen: '#245B45',
  snow: '#F5F8FF',
  red: '#C83E4D',
  warmGold: '#FFD580',
  heartPink: '#FFB6C1',
} as const;

export const ISLAND_CONFIG = {
  /** Walkable circular island radius (units). */
  radius: 14,
  /** Player capsule approximate collision radius (units). */
  playerRadius: 0.42,
  /** Base walk speed (units per second). */
  moveSpeed: 3.4,
  /** Server simulation tick rate (Hz). */
  tickRateHz: 20,
  /** Periodic position persistence interval (ms). */
  persistIntervalMs: 15_000,
} as const;

export interface StaticObstacle {
  id: string;
  label: string;
  x: number;
  z: number;
  radius: number;
  /** Blocks walking and line-of-sight for hugs. */
  blocksHug: boolean;
}

export const SCENE_LANDMARKS = {
  tree: { id: 'tree', label: 'Cây thông trung tâm', x: 0, z: 0, radius: 3.45, blocksHug: true },
  cabin: { id: 'cabin', label: 'Nhà tuyết', x: -7.4, z: -6.6, radius: 3.2, blocksHug: true },
  santa: { id: 'santa', label: 'Ông già Noel', x: 7, z: -6.1, radius: 2.45, blocksHug: true },
  bench: { id: 'bench', label: 'Ghế dài', x: -8.2, z: 4.4, radius: 1.05, blocksHug: true },
  campfire: { id: 'campfire', label: 'Lửa trại', x: -7.3, z: 7.25, radius: 0.95, blocksHug: true },
  snowman: { id: 'snowman', label: 'Người tuyết', x: 5.35, z: 8.75, radius: 0.65, blocksHug: true },
  sled: { id: 'sled', label: 'Xe trượt quà', x: 9.25, z: -1.65, radius: 0.95, blocksHug: true },
} satisfies Record<string, StaticObstacle>;

// Clusters behind the landmarks and at the outer flanks, leaving the front approach open.
export const FOREST_CLUSTERS = [
  [[-11.2, -6.9, 0.92], [-10.4, -9.4, 1.24], [-8.4, -10.7, 0.82]],
  [[-6.8, -11.6, 1.38], [-4.5, -12.3, 1.04], [-2.6, -11.7, 0.72]],
  [[2.9, -12.3, 0.9], [4.9, -11.8, 1.28], [7.2, -11.2, 1.42], [8.6, -9.3, 0.78]],
  [[10.2, -8.3, 1.15], [11.9, -6.5, 0.86], [12.6, -3.9, 0.72]],
  [[-12.4, -2.0, 1.06], [-13.2, 0.55, 0.68]],
  [[12.3, 1.7, 0.96], [12.2, 4.1, 0.78], [10.4, 7.6, 0.88]],
  [[8.1, 8.95, 0.76]],
] as const;

export const PATH_LANTERNS = [
  { x: -6.45, z: 0.95 },
  { x: 4.05, z: -4.85 },
  { x: 6.25, z: 2.35 },
  { x: 3.35, z: 7.45 },
] as const;

export const BENCH_YAW = 0.55;
export const BENCH_LIGHT_LOCAL_POSTS = [
  { x: -1.48, z: -0.66 },
  { x: 1.48, z: -0.66 },
] as const;

export const BENCH_LIGHT_POSTS = BENCH_LIGHT_LOCAL_POSTS.map(({ x, z }) => ({
  x: SCENE_LANDMARKS.bench.x + x * Math.cos(BENCH_YAW) + z * Math.sin(BENCH_YAW),
  z: SCENE_LANDMARKS.bench.z - x * Math.sin(BENCH_YAW) + z * Math.cos(BENCH_YAW),
}));

export const CABIN_FENCE = { x: -3.65, z: -8.35, posts: [-0.95, 0, 0.95] } as const;

export interface FenceSegment {
  id: string;
  x: number;
  z: number;
  yaw: number;
  posts: readonly number[];
}

export const VILLAGE_FENCES: readonly FenceSegment[] = [
  { id: 'cabin-side', x: CABIN_FENCE.x, z: CABIN_FENCE.z, yaw: 0.08, posts: CABIN_FENCE.posts },
  { id: 'bench-west', x: -10.15, z: 7.1, yaw: 0.96, posts: [-1.15, -0.38, 0.38, 1.15] },
  { id: 'fire-south', x: -7.55, z: 10.75, yaw: -0.25, posts: [-1.05, 0, 1.05] },
  { id: 'snowman-south', x: 3.85, z: 11.2, yaw: 0.24, posts: [-1.05, 0, 1.05] },
] as const;

export const CAMPFIRE_SEATS = [
  { x: -8.72, z: 7.65, yaw: -0.35 },
  { x: -6.82, z: 8.68, yaw: 0.58 },
  { x: -5.85, z: 7.42, yaw: 1.32 },
] as const;

export const WORLD_OBSTACLES: readonly StaticObstacle[] = [
  ...Object.values(SCENE_LANDMARKS),
  ...FOREST_CLUSTERS.flatMap((cluster, group) => cluster.map(([x, z, scale], index) => ({
    id: `pine-${group}-${index}`, label: 'Cây thông', x, z, radius: scale * 0.42, blocksHug: true,
  }))),
  ...PATH_LANTERNS.map(({ x, z }, i) => ({
    id: `lantern-${i}`, label: 'Đèn lồng', x, z, radius: 0.16, blocksHug: false,
  })),
  ...BENCH_LIGHT_POSTS.map(({ x, z }, i) => ({
    id: `bench-post-${i}`, label: 'Cột đèn dây', x, z, radius: 0.16, blocksHug: false,
  })),
  ...VILLAGE_FENCES.flatMap((fence) =>
    fence.posts.map((offset, i) => ({
      id: `fence-${fence.id}-${i}`,
      label: 'Hàng rào',
      x: fence.x + offset * Math.cos(fence.yaw),
      z: fence.z - offset * Math.sin(fence.yaw),
      radius: 0.26,
      blocksHug: true,
    })),
  ),
  ...CAMPFIRE_SEATS.map(({ x, z }, i) => ({
    id: `fire-seat-${i}`, label: 'Ghế gỗ cạnh lửa', x, z, radius: 0.43, blocksHug: false,
  })),
];

export function isHugPathBlocked(a: { x: number; z: number }, b: { x: number; z: number }): boolean {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const lengthSquared = dx * dx + dz * dz;
  if (lengthSquared < 0.00001) return false;

  return WORLD_OBSTACLES.some((obstacle) => {
    if (!obstacle.blocksHug) return false;
    const projection = ((obstacle.x - a.x) * dx + (obstacle.z - a.z) * dz) / lengthSquared;
    const t = Math.max(0, Math.min(1, projection));
    return Math.hypot(obstacle.x - a.x - t * dx, obstacle.z - a.z - t * dz) < obstacle.radius;
  });
}

export const CHARACTER_SPAWNS: Record<CharacterId, { displayName: string; x: number; y: number; z: number; rotationY: number }> = {
  hiu: { displayName: 'Híu', x: -1.1, y: 0, z: 6, rotationY: 0.25 },
  be: { displayName: 'Bé', x: 1.1, y: 0, z: 6, rotationY: -0.25 },
};
