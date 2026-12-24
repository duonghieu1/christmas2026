import React, { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { COLORS, SCENE_LANDMARKS, type PlayerState } from '@our-little-christmas/shared';
import { createRadialGlowTexture } from './sceneTextures';

const tiers = [
  { base: 1.19, radius: 3.34, height: 3.27, color: '#1E583C' },
  { base: 2.64, radius: 2.89, height: 3.03, color: '#286645' },
  { base: 4.03, radius: 2.39, height: 2.8, color: '#34734A' },
  { base: 5.44, radius: 1.87, height: 2.47, color: '#3C8150' },
  { base: 6.85, radius: 1.24, height: 2.27, color: '#498952' },
];
const ornamentColors = ['#CD243C', '#FFBB44', '#258CC1', '#F9EBB7', '#CC3C57'];
const foliageProfile = [
  [0, 0.16], [0.47, 0.14], [0.74, 0.075], [0.87, 0.022], [0.95, 0],
  [0.99, 0.035], [1, 0.080], [0.985, 0.145], [0.935, 0.225], [0.85, 0.323],
  [0.71, 0.455], [0.55, 0.605], [0.36, 0.75], [0.19, 0.875], [0.05, 0.973], [0, 1],
];
const tierWave = (angle: number, base: number) =>
  Math.cos(angle * 8 + base * 1.12) + 0.21 * Math.sin(angle * 3 - base * 0.8);

function PineTier({ radius, height, base, color }: (typeof tiers)[number]) {
  const profile = useMemo(() => foliageProfile.map(([r, y]) => new THREE.Vector2(r * radius, y * height)), [radius, height]);
  const decorate = useCallback((geometry: THREE.LatheGeometry) => {
    const vertices = geometry.attributes.position;
    const colors = new Float32Array(vertices.count * 3);
    const tint = new THREE.Color();
    for (let i = 0; i < vertices.count; i += 1) {
      const x = vertices.getX(i);
      const y = vertices.getY(i);
      const z = vertices.getZ(i);
      const rim = Math.max(0, 1 - y / height) ** 3 * Math.min(1, Math.hypot(x, z) / (radius * 0.7));
      const scallop = tierWave(Math.atan2(z, x), base);
      const spread = 1 + scallop * rim * 0.086;
      vertices.setXYZ(i, x * spread, y - scallop * rim * radius * 0.124, z * spread);
      const brightness = 0.74 + 0.26 * THREE.MathUtils.smoothstep(y / height, 0.01, 0.28);
      tint.setRGB(brightness, brightness, brightness).toArray(colors, i * 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
  }, [base, height, radius]);

  return (
    <mesh position={[0, base, 0]} castShadow receiveShadow>
      <latheGeometry args={[profile, 80]} onUpdate={decorate} />
      <meshStandardMaterial color={color} vertexColors roughness={0.57} />
    </mesh>
  );
}

export function GiftBox({
  position, color, ribbon, scale = 1, yaw = 0,
}: {
  position: [number, number, number]; color: string; ribbon: string; scale?: number; yaw?: number;
}) {
  return (
    <group position={position} rotation-y={yaw} scale={scale}>
      <RoundedBox args={[0.69, 0.58, 0.64]} radius={0.055} smoothness={2} position={[0, 0.29, 0]} castShadow>
        <meshStandardMaterial color={color} roughness={0.55} />
      </RoundedBox>
      <mesh position={[0, 0.3, 0]}>
        <boxGeometry args={[0.12, 0.605, 0.65]} />
        <meshStandardMaterial color={ribbon} metalness={0.15} roughness={0.37} />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <boxGeometry args={[0.7, 0.607, 0.115]} />
        <meshStandardMaterial color={ribbon} metalness={0.15} roughness={0.37} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.095, 0.673, 0]} scale={[1.2, 0.62, 1]} rotation-z={side * 0.44}>
          <torusGeometry args={[0.091, 0.024, 8, 16]} />
          <meshStandardMaterial color={ribbon} metalness={0.15} roughness={0.37} />
        </mesh>
      ))}
    </group>
  );
}

function TreeStar() {
  const facets = useMemo(() => {
    const vertices: number[] = [];
    const shades: number[] = [];
    const gold = ['#FFC94E', '#FFF5AC', '#FFDA61', '#F3A827', '#FFE787'].map((value) => new THREE.Color(value));
    const outline = Array.from({ length: 10 }, (_, i) => {
      const angle = Math.PI / 2 + i * Math.PI / 5;
      const radius = i % 2 === 0 ? 0.98 : 0.41;
      return [Math.cos(angle) * radius, Math.sin(angle) * radius, 0] as const;
    });
    for (let i = 0; i < outline.length; i += 1) {
      const a = outline[i];
      const b = outline[(i + 1) % outline.length];
      vertices.push(0, 0, 0.38, ...a, ...b, 0, 0, -0.25, ...b, ...a);
      for (let j = 0; j < 6; j += 1) {
        const color = gold[j < 3 ? (i * 2 + i % 2) % gold.length : (i + 2) % gold.length];
        shades.push(color.r, color.g, color.b);
      }
    }
    return { vertices: new Float32Array(vertices), colors: new Float32Array(shades) };
  }, []);

  return (
    <mesh position={[0, 9.66, 0]} rotation-x={-0.29}>
      <bufferGeometry onUpdate={(geometry) => geometry.computeVertexNormals()}>
        <bufferAttribute attach="attributes-position" args={[facets.vertices, 3]} />
        <bufferAttribute attach="attributes-color" args={[facets.colors, 3]} />
      </bufferGeometry>
      <meshStandardMaterial vertexColors emissive="#FFBF4A" emissiveIntensity={0.23} metalness={0.19} roughness={0.4} />
    </mesh>
  );
}

const garlands = tiers.map(({ radius, base, height }, tier) => {
  const anchor = (angle: number) => {
    const wave = tierWave(angle, base);
    const reach = radius * (1.022 + 0.071 * wave);
    const y = base + height * 0.205 - radius * 0.037 * wave -
      (0.13 + radius * 0.065) * Math.sin(angle * 2 + tier * 0.92) ** 2;
    return new THREE.Vector3(Math.cos(angle) * reach, y, Math.sin(angle) * reach);
  };
  const wire = new THREE.CatmullRomCurve3(
    Array.from({ length: 120 }, (_, i) => anchor(i * Math.PI / 60)), true,
  );
  const count = 30 - tier * 4;
  const bulbs = Array.from({ length: count }, (_, i) => anchor((i + 0.39) * Math.PI * 2 / count));
  return { wire, bulbs };
});
const bulbAnchors = garlands.flatMap(({ bulbs }) => bulbs);
const bulbHaloPositions = new Float32Array(bulbAnchors.flatMap(({ x, y, z }) => [x, y - 0.049, z]));

function TreeLights() {
  const lights = useRef<THREE.InstancedMesh>(null);
  const halo = useMemo(() => createRadialGlowTexture(32, 2.4), []);
  useEffect(() => () => halo.dispose(), [halo]);
  const transform = useMemo(() => new THREE.Object3D(), []);
  const colors = useMemo(() => ['#FFE9AD', '#FFD27B', '#FFF5D3'].map((color) => new THREE.Color(color)), []);
  const tint = useMemo(() => new THREE.Color(), []);
  const positionBulbs = useCallback((mesh: THREE.InstancedMesh) => {
    bulbAnchors.forEach((position, i) => {
      transform.position.copy(position);
      transform.position.y -= 0.049;
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [transform]);

  useFrame(({ clock }) => {
    const mesh = lights.current;
    if (!mesh) return;
    for (let i = 0; i < mesh.count; i += 1) {
      const brightness = 0.99 + 0.18 * Math.sin(clock.elapsedTime * 2.25 + i * 1.8);
      mesh.setColorAt(i, tint.copy(colors[i % colors.length]).multiplyScalar(brightness));
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <>
      {garlands.map(({ wire }, i) => (
        <mesh key={i}>
          <tubeGeometry args={[wire, 120, 0.025, 4, true]} />
          <meshStandardMaterial color="#8F7143" emissive="#C49A52" emissiveIntensity={0.24} roughness={0.84} />
        </mesh>
      ))}
      <instancedMesh ref={lights} args={[undefined, undefined, bulbAnchors.length]} frustumCulled={false} onUpdate={positionBulbs}>
        <sphereGeometry args={[0.087, 10, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[bulbHaloPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial map={halo} color="#FFD481" size={18} sizeAttenuation={false} transparent opacity={0.75} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </points>
    </>
  );
}

const DecoratedCrown = memo(function DecoratedCrown() {
  return (
    <>
      {tiers.map((tier) => <PineTier key={tier.base} {...tier} />)}
      <TreeLights />
      <TreeStar />
      {tiers.flatMap(({ radius, base }, tier) =>
        Array.from({ length: 10 - tier }, (_, i) => {
          const angle = i * Math.PI * 2 / (10 - tier) + tier * 0.6;
          const wave = tierWave(angle, base);
          const reach = radius * (1.018 + 0.081 * wave);
          const size = 0.225 - tier * 0.019 + (i % 3) * 0.034;
          return (
            <group key={`${tier}-${i}`} position={[Math.cos(angle) * reach, base - 0.16 - radius * 0.101 * wave, Math.sin(angle) * reach]}>
              <mesh>
                <sphereGeometry args={[size, 18, 13]} />
                <meshStandardMaterial color={ornamentColors[(i + tier * 2) % ornamentColors.length]} metalness={0.19} roughness={0.24} />
              </mesh>
              <mesh position-y={size + 0.022}>
                <cylinderGeometry args={[0.051, 0.066, 0.065, 10]} />
                <meshStandardMaterial color={COLORS.warmGold} metalness={0.3} roughness={0.32} />
              </mesh>
            </group>
          );
        }))}
    </>
  );
});
export function ChristmasTree({ focus }: { focus?: PlayerState }) {
  const crown = useRef<THREE.Group>(null);
  const opacity = useRef(1);
  const viewDirection = useMemo(() => new THREE.Vector3(), []);
  const tree = SCENE_LANDMARKS.tree;
  useFrame(({ camera }, delta) => {
    if (!crown.current) return;
    camera.getWorldDirection(viewDirection);
    const cameraSlope = Math.abs(viewDirection.y / viewDirection.z);
    const distanceBehind = focus ? tree.z - focus.position.z : 0;
    const viewHeight = 0.9 + distanceBehind * cameraSlope;
    const crownWidth = 3.45 * (1 - Math.max(0, viewHeight - 2) / 10);
    const behind = focus && distanceBehind > 0 && viewHeight < 9.5 &&
      Math.abs(focus.position.x - tree.x) < crownWidth + 0.35;
    const goal = behind ? 0.24 : 1;
    if (Math.abs(opacity.current - goal) < 0.001) return;
    opacity.current = THREE.MathUtils.lerp(opacity.current, goal, 1 - Math.exp(-delta * 8));
    if (Math.abs(opacity.current - goal) < 0.001) opacity.current = goal;
    crown.current.traverse((child) => {
      if (child instanceof THREE.Points && child.material instanceof THREE.PointsMaterial) {
        child.material.opacity = opacity.current * 0.75;
        return;
      }
      if (!(child instanceof THREE.Mesh) || Array.isArray(child.material)) return;
      const faded = opacity.current < 1;
      if (child.material.transparent !== faded) {
        child.material.transparent = faded;
        child.material.depthWrite = !faded;
        child.material.needsUpdate = true;
      }
      child.material.opacity = opacity.current;
    });
  });

  return (
    <group name="village-christmas-tree" position={[tree.x, 0, tree.z]}>
      <mesh position-y={0.96} receiveShadow castShadow>
        <cylinderGeometry args={[0.53, 0.73, 1.92, 20]} />
        <meshStandardMaterial color="#65412A" roughness={0.86} />
      </mesh>
      <group ref={crown}>
        <DecoratedCrown />
      </group>
      <pointLight position={[0, 2.45, 2.2]} color="#FFC079" intensity={28} distance={8} />
      {Array.from({ length: 14 }, (_, i) => {
        const angle = i * Math.PI * 2 / 14 + 0.19;
        const radius = i % 2 === 0 ? 2.58 : 1.93;
        return (
          <GiftBox
            key={i}
            position={[Math.cos(angle) * radius, 0, Math.sin(angle) * radius]}
            color={ornamentColors[i % ornamentColors.length]}
            ribbon={i % 3 === 1 ? '#B62442' : '#FFD777'}
            scale={0.7 + (i % 4) * 0.21}
            yaw={angle * 1.7}
          />
        );
      })}
    </group>
  );
}
