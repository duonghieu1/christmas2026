import React, { memo, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { FOREST_CLUSTERS, ISLAND_CONFIG } from '@our-little-christmas/shared';

type Point = [number, number, number];
type Instance = { position: Point; scale: Point; yaw?: number; color: string };

function Instances({ items, children, castShadow = false, glow = false }: {
  items: Instance[]; children: ReactNode; castShadow?: boolean; glow?: boolean;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const transform = new THREE.Object3D();
    const tint = new THREE.Color();
    items.forEach(({ position, scale, yaw, color }, i) => {
      transform.position.set(...position);
      transform.scale.set(...scale);
      transform.rotation.y = yaw ?? 0;
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
      mesh.setColorAt(i, tint.set(color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items]);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, items.length]} receiveShadow castShadow={castShadow}>
      {children}
      {glow ? <meshBasicMaterial toneMapped={false} /> : <meshStandardMaterial roughness={0.88} />}
    </instancedMesh>
  );
}

const treeColors = ['#376447', '#305B48', '#4F714C', '#496D57', '#244F40'];
const forest = FOREST_CLUSTERS.flat()
  .map(([x, z, scale], i) => ({ x, z, scale, yaw: (i * 2.39996) % (Math.PI * 2), i }));

const trunks: Instance[] = forest.map(({ x, z, scale, yaw }) => ({
  position: [x, 0.39 * scale, z], scale: [0.53 * scale, 0.78 * scale, 0.53 * scale], yaw, color: '#715039',
}));
const branches: Instance[] = forest.flatMap(({ x, z, scale, yaw, i }) =>
  [0, 1, 2].map((tier) => {
    const width = (2.16 - tier * 0.47) * scale;
    return {
      position: [x + Math.cos(yaw) * tier * 0.075, (1.21 + tier * 0.95) * scale, z + Math.sin(yaw) * tier * 0.075],
      scale: [width, (1.96 - tier * 0.21) * scale, width],
      yaw: yaw + tier * 0.34,
      color: treeColors[(i + (tier === 2 ? 1 : 0)) % treeColors.length],
    };
  }),
);
const snowCaps: Instance[] = forest.flatMap(({ x, z, scale, yaw, i }) =>
  (i % 3 === 1 ? [1, 2] : [0, 2]).map((tier) => {
    const width = (1.85 - tier * 0.29) * scale;
    return {
      position: [x + Math.cos(yaw) * tier * 0.075, (1.59 + tier * 0.91) * scale, z + Math.sin(yaw) * tier * 0.075],
      scale: [width, (1.46 - tier * 0.12) * scale, width],
      yaw: yaw + tier * 0.34,
      color: i % 2 ? '#F0E8EA' : '#FAF4EC',
    };
  }),
);
const forestLights: Instance[] = forest.flatMap(({ x, z, scale, yaw, i }) =>
  i % 3 === 0 || scale >= 1.15 ? [0, 1].flatMap((tier) =>
    Array.from({ length: 13 }, (_, j) => {
      const angle = j * Math.PI * 2 / 13 + yaw;
      const radius = (0.96 - 0.19 * tier) * scale;
      return {
        position: [x + Math.cos(angle) * radius, (0.68 + 1.015 * tier - 0.085 * Math.sin(angle * 3) ** 2) * scale, z + Math.sin(angle) * radius] as Point,
        scale: [scale, scale, scale] as Point,
        color: j % 3 ? '#FFD98B' : '#FFF1BD',
      };
    }),
  ) : [],
);
const boughProfile = [[0, -0.41], [0.31, -0.43], [0.46, -0.49], [0.5, -0.43], [0.46, -0.29],
  [0.32, -0.015], [0.16, 0.26], [0.035, 0.47], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y));
const capProfile = [[0, -0.42], [0.31, -0.44], [0.42, -0.46], [0.48, -0.43], [0.49, -0.36],
  [0.38, -0.14], [0.25, 0.09], [0.12, 0.33], [0.03, 0.48], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y));

function scallopSnow(geometry: THREE.BufferGeometry) {
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i += 1) {
    const x = positions.getX(i);
    const z = positions.getZ(i);
    const y = positions.getY(i);
    const edge = Math.max(0, 0.5 - y) * Math.min(1, Math.hypot(x, z) * 2.2);
    const wave = Math.cos(Math.atan2(x, z) * 6) * edge;
    positions.setXYZ(i, x * (1 + wave * 0.1), y - wave * 0.105, z * (1 + wave * 0.1));
  }
  geometry.computeVertexNormals();
}

function Forest() {
  return (
    <group name="clustered-pine-forest">
      <Instances items={trunks} castShadow><cylinderGeometry args={[0.43, 0.5, 1, 8]} /></Instances>
      <Instances items={branches} castShadow><latheGeometry args={[boughProfile, 24]} onUpdate={scallopSnow} /></Instances>
      <Instances items={snowCaps}><latheGeometry args={[capProfile, 24]} onUpdate={scallopSnow} /></Instances>
      <Instances items={forestLights} glow><sphereGeometry args={[0.055, 8, 6]} /></Instances>
    </group>
  );
}

const stoneColors = ['#B5A08D', '#C4AC8F', '#CDB49A', '#A99283', '#D3BDA5'];
const woodColors = ['#A37452', '#B58761', '#966749', '#BD9269'];
const stoneTiles: Instance[] = [4.34, 5.17].flatMap((radius, row) =>
  Array.from({ length: row ? 33 : 28 }, (_, i) => {
    const angle = ((i + row * 0.38) / (row ? 33 : 28)) * 2 * Math.PI;
    const r = radius + 0.125 * Math.sin(i * 1.74 + row);
    return {
      position: [Math.cos(angle) * r, 0.026, Math.sin(angle) * r],
      scale: [0.72 + (i % 4) * 0.095, 0.095, 0.49 + ((i + row) % 4) * 0.075],
      yaw: -angle - Math.PI / 2 + Math.sin(i * 2) * 0.19,
      color: stoneColors[(i + row * 3) % stoneColors.length],
    };
  }),
);

const trailPoints: [number, number][][] = [
  [[-6.87, -4.15], [-6.3, -3.68], [-5.57, -3.22], [-4.66, -2.87]],
  [[6.62, -4.14], [6.12, -3.62], [5.52, -3.17], [4.69, -2.84]],
  [[-8.4, 6.0], [-7.5, 5.47], [-6.65, 4.97], [-5.78, 4.16], [-4.63, 3.05]],
  [[-0.25, 14.1], [-0.29, 12.57], [0.02, 10.42], [0.48, 8.21], [0.4, 5.44]],
  [[10.65, 6.24], [9.4, 5.81], [8.15, 4.91], [6.8, 4.14], [5.27, 2.94], [4.79, 2.5]],
];
const trailCurves = trailPoints.map((points) =>
  new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0.04, z))),
);
const trailSamples = trailCurves.flatMap((curve) => curve.getSpacedPoints(Math.ceil(curve.getLength() / 0.16)));
const planks: Instance[] = trailCurves.flatMap((curve, trail) => {
  const count = Math.ceil(curve.getLength() / 0.49);
  return Array.from({ length: count }, (_, i): Instance => {
    const u = (i + 0.48) / count;
    const tangent = curve.getTangentAt(u);
    const position = curve.getPointAt(u);
    return {
      position: [position.x, position.y, position.z],
      scale: [0.99 + (i % 3) * 0.08, 0.087, 0.31 + (i % 3) * 0.066],
      yaw: Math.atan2(tangent.x, tangent.z) + Math.sin(i * 2.13) * 0.12,
      color: woodColors[(trail + i) % woodColors.length],
    };
  }).filter(({ position }) => Math.hypot(position[0], position[2]) > 5.66);
});

const drifts: Instance[] = [
  [-9.2, -3.7, 1.45, 0.95], [-7, -9.25, 1.15, 0.82], [-3.8, -6, 1.08, 0.85],
  [-10.5, 2.35, 1.4, 1.12], [-10.4, 5.0, 1.2, 1.02], [-5.7, 6.65, 1.1, 0.81],
  [-3.15, 9.2, 1.18, 0.86], [-4.65, 11.0, 1.2, 0.84], [2.0, 10.82, 1.08, 0.98],
  [7.05, 8.33, 1.48, 0.94], [10.65, 7.15, 1.42, 0.77], [10.6, 1.96, 1.48, 0.96],
  [9.28, -4.04, 1.0, 0.83], [3.62, -7.43, 1.17, 0.86], [1.48, -9.84, 1.32, 0.88],
].map(([x, z, a, b], i) => ({
  position: [x, -0.07, z], scale: [a, 0.23 + (i % 3) * 0.062, b],
  yaw: i * 2.4, color: i % 3 === 0 ? '#FFF5E9' : '#F8EEE7',
}));

const { radius } = ISLAND_CONFIG;
const surfaceRings = Array.from({ length: 78 }, (_, i) =>
  [14.68 * (1 - i / 77), 0] as const,
);
const snowProfile = [
  [0, -0.61], [radius + 0.68, -0.61], [radius + 1.13, -0.51],
  [radius + 1.38, -0.35], [radius + 1.40, -0.20], [radius + 1.24, -0.08],
  [radius + 0.99, -0.018], ...surfaceRings,
].map(([x, y]) => new THREE.Vector2(x, y));
const earthProfile = [
  [0, -1.98], [radius + 0.17, -1.98], [radius + 0.44, -1.86],
  [radius + 0.64, -1.52], [radius + 0.78, -1.1], [radius + 0.91, -0.58],
  [radius + 0.92, -0.38], [0, -0.38],
].map(([x, y]) => new THREE.Vector2(x, y));

function shoreVariation(angle: number) {
  return Math.sin(angle * 5 + 0.53) * 0.26 +
    Math.cos(angle * 9 - 0.83) * 0.15 + Math.sin(angle * 14) * 0.075;
}

function closestTrail(x: number, z: number) {
  let nearest = Infinity;
  for (const point of trailSamples) {
    const dx = x - point.x;
    const dz = z - point.z;
    nearest = Math.min(nearest, dx * dx + dz * dz);
  }
  return Math.sqrt(nearest);
}

function sculptSnow(geometry: THREE.BufferGeometry) {
  const positions = geometry.attributes.position;
  const colors = new Float32Array(positions.count * 3);
  const snow = new THREE.Color('#F1EEEF');
  const snowShade = new THREE.Color('#DADDEA');
  const trail = new THREE.Color('#D9BCA3');
  const tint = new THREE.Color();

  for (let i = 0; i < positions.count; i += 1) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const angle = Math.atan2(z, x);
    const distance = Math.hypot(x, z);
    const edge = THREE.MathUtils.smoothstep(distance, 11.5, 15.4);
    const outline = distance > 0 ? 1 + edge * shoreVariation(angle) / distance : 1;
    const ripples = Math.cos(angle * 7 + 0.7) * 0.07 + Math.sin(angle * 11) * 0.04;
    tint.copy(snow).lerp(snowShade, THREE.MathUtils.smoothstep(-y, 0.045, 0.52));

    if (y < 0) {
      positions.setXYZ(i, x * outline, y + edge * ripples, z * outline);
    } else {
      const ring = Math.abs(distance - 4.76 - 0.11 * Math.sin(angle * 5));
      const spoke = closestTrail(x, z);
      const lane = Math.min(ring - 0.94, spoke - 0.74);
      const variation = Math.sin(x * 1.17 + z * 0.69) * 0.052 + Math.cos(z * 1.64 - x * 0.72) * 0.035;
      const painted = 1 - THREE.MathUtils.smoothstep(lane + variation, -0.18, 0.17);
      const bank = Math.exp(-Math.pow((lane - 0.32) / 0.41, 2)) * (0.105 + 0.043 * Math.sin(x + z * 1.2));
      const rim = edge * (0.045 + ripples * 0.72);
      const rootSnow = 0.125 * (1 - THREE.MathUtils.smoothstep(Math.abs(distance - 3.49), 0.015, 0.42));
      const height = (bank + rim + variation * 0.68 + rootSnow) * (1 - painted) - painted * 0.024;
      positions.setXYZ(i, x * outline, height, z * outline);
      tint.lerp(trail, painted * 0.94);
    }
    tint.toArray(colors, i * 3);
  }
  geometry.computeVertexNormals();
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

function sculptEarth(geometry: THREE.BufferGeometry) {
  const positions = geometry.attributes.position;
  const colors = new Float32Array(positions.count * 3);
  const tint = new THREE.Color();
  for (let i = 0; i < positions.count; i += 1) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const angle = Math.atan2(z, x);
    const distance = Math.hypot(x, z);
    const waver = distance > 0 ? 1 + shoreVariation(angle) / distance : 1;
    positions.setXYZ(i, x * waver, y, z * waver);
    const grain = Math.cos(11 * angle) * 0.09 + Math.sin(25 * angle + y * 3) * 0.07;
    tint.set('#AE7958').multiplyScalar(0.78 + grain + (y + 1.98) * 0.13).toArray(colors, i * 3);
  }
  geometry.computeVertexNormals();
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

const edgePebbles: Instance[] = Array.from({ length: 15 }, (_, i) => {
  const angle = 0.14 + i * 0.2;
  const height = -1.26 + 0.24 * Math.sin(i * 3.17);
  const stretch = 14.7 + shoreVariation(angle) + (height + 1.26) * 0.32;
  return {
    position: [Math.cos(angle) * stretch, height, Math.sin(angle) * stretch],
    scale: [0.24 + (i % 4) * 0.055, 0.133 + (i % 3) * 0.059, 0.19],
    yaw: -angle - Math.PI / 2,
    color: i % 2 ? '#B69783' : '#987D6E',
  };
});

export const VillageGround = memo(function VillageGround() {
  const cobble = useMemo(() => new RoundedBoxGeometry(1, 1, 1, 2, 0.17), []);
  useEffect(() => () => cobble.dispose(), [cobble]);
  return (
    <>
      <mesh position-y={-2.04} rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[48, 72]} />
        <meshStandardMaterial color="#96A2B9" roughness={1} />
      </mesh>
      <mesh receiveShadow>
        <latheGeometry args={[earthProfile, 144]} onUpdate={sculptEarth} />
        <meshStandardMaterial vertexColors roughness={0.97} />
      </mesh>
      <Instances items={edgePebbles}><dodecahedronGeometry args={[1, 0]} /></Instances>
      <mesh receiveShadow>
        <latheGeometry args={[snowProfile, 144]} onUpdate={sculptSnow} />
        <meshStandardMaterial vertexColors roughness={0.93} />
      </mesh>
      <Instances items={stoneTiles}><primitive object={cobble} attach="geometry" /></Instances>
      <Instances items={planks}><boxGeometry /></Instances>
      <Instances items={drifts}><sphereGeometry args={[1, 13, 9]} /></Instances>
      <Forest />
    </>
  );
});
