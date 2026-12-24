import React, { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrthographicCamera } from '@react-three/drei';
import { CylinderCollider, Physics, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import {
  COLORS,
  BENCH_YAW,
  ISLAND_CONFIG,
  SCENE_LANDMARKS,
  type CharacterId,
  type HugState,
  type PlayerState,
} from '@our-little-christmas/shared';
import { CharacterPlaceholder } from '../characters';
import { ChristmasTree } from './ChristmasTree';
import { SeatedSanta, SnowCabin } from './HolidayDecorations';
import { VillageGround } from './VillageGround';
import { GoldenMotes, VillageDetails } from './VillageDetails';

const skyColor = '#7E8DA9';

interface IslandSceneProps {
  players?: Partial<Record<CharacterId, PlayerState>>;
  hug?: HugState;
  focusCharacterId?: CharacterId | null;
}

function SnowParticles() {
  const count = 270;
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      arr[i * 3] = (Math.random() - 0.5) * 45;
      arr[i * 3 + 1] = Math.random() * 16 + 0.5;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 43;
    }
    return arr;
  }, []);

  useFrame((_state, delta) => {
    const pts = pointsRef.current;
    if (!pts) return;
    const attr = pts.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < count; i += 1) {
      let y = attr.getY(i) - delta * (0.38 + (i % 5) * 0.085);
      if (y < 0) y = 16;
      attr.setX(i, attr.getX(i) + delta * 0.13);
      if (attr.getX(i) > 22.5) attr.setX(i, -22.5);
      attr.setY(i, y);
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color={COLORS.snow} size={0.102} transparent opacity={0.79} depthWrite={false} />
    </points>
  );
}

function FloatingHearts({ active, center }: { active: boolean; center: { x: number; z: number } | null }) {
  const ref = useRef<THREE.Group>(null);
  const shape = useMemo(() => {
    const heart = new THREE.Shape();
    heart.moveTo(0, -0.26);
    heart.bezierCurveTo(-0.76, 0.2, -0.29, 0.61, 0, 0.27);
    heart.bezierCurveTo(0.29, 0.61, 0.76, 0.2, 0, -0.26);
    return heart;
  }, []);

  useFrame(({ clock, camera }) => {
    ref.current?.children.forEach((heart, i) => {
      const phase = (clock.elapsedTime * 0.55 + i / 3) % 1;
      heart.position.y = 1.9 + phase * 1.3;
      heart.quaternion.copy(camera.quaternion);
      heart.scale.setScalar(Math.sin(phase * Math.PI) * (i === 1 ? 0.72 : 0.48));
    });
  });

  if (!active || !center) return null;
  return (
    <group ref={ref} position={[center.x, 0, center.z]}>
      {[-0.36, 0, 0.36].map((x) => (
        <mesh key={x} position={[x, 0, 0]}>
          <shapeGeometry args={[shape]} />
          <meshBasicMaterial color={COLORS.heartPink} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

function IslandCamera({ players, hug, focusCharacterId }: IslandSceneProps) {
  const viewport = useThree((state) => state.size);
  const target = useRef(new THREE.Vector3(0, 1.98, -0.47));
  const focus = focusCharacterId ? players?.[focusCharacterId] : undefined;
  const center = hug?.active ? hug.center : null;
  const overviewZoom = Math.min(viewport.width / 33.6, viewport.height / 27.1);
  const walkingZoom = Math.min(viewport.width / 23.5, viewport.height / 18);

  useFrame(({ camera }, delta) => {
    if (!(camera instanceof THREE.OrthographicCamera)) return;
    const destination = center ?? focus?.position;
    const alpha = 1 - Math.exp(-delta * 4);
    const follow = center ? 1 : 0.63;
    target.current.x = THREE.MathUtils.lerp(target.current.x, (destination?.x ?? 0) * follow, alpha);
    target.current.y = THREE.MathUtils.lerp(target.current.y, center ? 1.4 : focus ? 2.45 : 1.98, alpha);
    target.current.z = THREE.MathUtils.lerp(target.current.z, destination ? destination.z * follow - (center ? 0 : 1.6) : -0.47, alpha);
    const { x, y, z } = target.current;
    camera.position.set(x, y + 19, z + 22);
    camera.lookAt(target.current);
    const targetZoom = center ? walkingZoom * 1.52 : focus ? walkingZoom : overviewZoom;
    camera.zoom = THREE.MathUtils.lerp(camera.zoom, targetZoom, alpha);
    camera.updateProjectionMatrix();
  });

  return <OrthographicCamera makeDefault position={[0, 20.98, 21.53]} zoom={overviewZoom} near={0.1} far={100} />;
}

function IslandWorld({ players, hug, focusCharacterId }: IslandSceneProps) {
  const { bench } = SCENE_LANDMARKS;

  return (
    <>
      <color attach="background" args={[skyColor]} />
      <fog attach="fog" args={[skyColor, 32, 72]} />

      <hemisphereLight intensity={1.51} color="#ECF1FF" groundColor="#8A788A" />
      <directionalLight position={[6, 8, -12]} color="#D2DDF9" intensity={0.58} />
      <directionalLight
        position={[-9, 18, 11]}
        intensity={1.65}
        color="#FFEDDB"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-17}
        shadow-camera-right={17}
        shadow-camera-top={17}
        shadow-camera-bottom={-17}
        shadow-camera-far={52}
        shadow-normalBias={0.04}
        shadow-radius={4.1}
      />

      <Suspense fallback={null}>
        <Physics gravity={[0, -9.81, 0]}>
          <RigidBody type="fixed" colliders={false}>
            <CylinderCollider args={[0.25, ISLAND_CONFIG.radius + 0.75]} position={[0, -0.25, 0]} />
          </RigidBody>
        </Physics>
      </Suspense>
      <VillageGround />

      <ChristmasTree focus={focusCharacterId ? players?.[focusCharacterId] : undefined} />
      <SnowCabin />
      <SeatedSanta />

      <group position={[bench.x, 0, bench.z]} rotation-y={BENCH_YAW}>
        {[-0.19, 0.005, 0.2].map((z, i) => (
          <mesh key={z} position={[0, 0.36, z]} castShadow>
            <boxGeometry args={[1.92, 0.12, 0.17]} />
            <meshStandardMaterial color={i % 2 ? "#9F6F49" : "#AD7950"} roughness={0.85} />
          </mesh>
        ))}
        {[0.54, 0.71, 0.86].map((y, i) => (
          <mesh key={y} position={[0, y, -0.281 - i * 0.029]} rotation-x={-0.13} castShadow>
            <boxGeometry args={[1.92, 0.139, 0.087]} />
            <meshStandardMaterial color="#A7744D" roughness={0.85} />
          </mesh>
        ))}
        {[-0.66, 0.66].map((x) => (
          <group key={x} position-x={x}>
            <mesh position={[0, 0.17, 0.145]} rotation-x={0.15} castShadow>
              <boxGeometry args={[0.14, 0.35, 0.13]} />
              <meshStandardMaterial color="#704B33" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.47, -0.26]} rotation-x={-0.14} castShadow>
              <boxGeometry args={[0.14, 0.96, 0.125]} />
              <meshStandardMaterial color="#704B33" roughness={0.85} />
            </mesh>
          </group>
        ))}
      </group>

      <VillageDetails />
      <GoldenMotes />

      {/* Active characters */}
      {players?.hiu?.online && <CharacterPlaceholder characterId="hiu" player={players.hiu} />}
      {players?.be?.online && <CharacterPlaceholder characterId="be" player={players.be} />}

      {/* Floating hearts while hugging */}
      <FloatingHearts active={Boolean(hug?.active)} center={hug?.center ?? null} />

      <SnowParticles />
    </>
  );
}

export function IslandScene(props: IslandSceneProps) {
  return (
    <Canvas shadows="percentage" dpr={[1, 1.6]} style={{ width: '100%', height: '100%' }}>
      <IslandCamera {...props} />
      <Suspense fallback={null}>
        <IslandWorld {...props} />
      </Suspense>
    </Canvas>
  );
}
