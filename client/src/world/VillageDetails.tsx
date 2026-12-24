import React, { memo, useEffect, useMemo, useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BENCH_LIGHT_LOCAL_POSTS, BENCH_YAW, CAMPFIRE_SEATS, PATH_LANTERNS, SCENE_LANDMARKS, VILLAGE_FENCES } from '@our-little-christmas/shared';
import { useGameStore } from '@/store';
import { GiftBox } from './ChristmasTree';

const wood = '#76503C';
const snow = '#FFF4EB';

function LanternPost({ x, z, yaw, lit }: { x: number; z: number; yaw: number; lit: boolean }) {
  return (
    <group position={[x, 0, z]} rotation-y={yaw}>
      <mesh position-y={1.03} castShadow>
        <boxGeometry args={[0.18, 2.06, 0.18]} />
        <meshStandardMaterial color={wood} roughness={0.9} />
      </mesh>
      <mesh position-y={0.13} castShadow>
        <boxGeometry args={[0.28, 0.28, 0.26]} />
        <meshStandardMaterial color="#9B785E" roughness={0.86} />
      </mesh>
      <mesh position-y={2.06} scale={[0.128, 0.067, 0.128]}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial color={snow} />
      </mesh>
      <mesh position={[0.255, 1.77, 0]} rotation-z={-0.09}>
        <boxGeometry args={[0.62, 0.118, 0.13]} />
        <meshStandardMaterial color={wood} roughness={0.9} />
      </mesh>
      <mesh position={[0.22, 1.59, 0]} rotation-z={-0.83}>
        <boxGeometry args={[0.38, 0.08, 0.096]} />
        <meshStandardMaterial color={wood} roughness={0.9} />
      </mesh>
      <group position={[0.49, 1.31, 0]}>
        <mesh>
          <boxGeometry args={[0.259, 0.34, 0.255]} />
          <meshStandardMaterial color="#FFE5A7" emissive="#FFAC40" emissiveIntensity={1.64} />
        </mesh>
        {[-1, 1].flatMap((xSign) => [-1, 1].map((zSign) => (
          <mesh key={`${xSign}-${zSign}`} position={[xSign * 0.138, 0, zSign * 0.138]}>
            <boxGeometry args={[0.026, 0.36, 0.026]} />
            <meshStandardMaterial color="#6D503D" roughness={0.8} />
          </mesh>
        )))}
        <mesh position-y={-0.183}>
          <boxGeometry args={[0.315, 0.061, 0.315]} />
          <meshStandardMaterial color="#684530" roughness={0.78} />
        </mesh>
        <mesh position-y={0.263} rotation-y={Math.PI / 4}>
          <coneGeometry args={[0.251, 0.188, 4]} />
          <meshStandardMaterial color="#684530" roughness={0.78} />
        </mesh>
        <mesh position-y={0.389}>
          <torusGeometry args={[0.043, 0.012, 6, 11]} />
          <meshStandardMaterial color="#79583E" roughness={0.7} />
        </mesh>
        {lit && <pointLight position={[0, -0.03, 0.16]} color="#FFAA4C" intensity={11} distance={4.35} />}
      </group>
    </group>
  );
}

const benchCable = new THREE.CatmullRomCurve3(
  Array.from({ length: 27 }, (_, i) => {
    const t = i / 26;
    const [a, b] = BENCH_LIGHT_LOCAL_POSTS;
    return new THREE.Vector3(THREE.MathUtils.lerp(a.x, b.x, t), 1.96 - 0.46 * Math.sin(Math.PI * t), a.z);
  }),
);

function Lanterns() {
  const { bench } = SCENE_LANDMARKS;
  return (
    <group name="village-lanterns">
      {PATH_LANTERNS.map(({ x, z }, i) => (
        <LanternPost key={i} x={x} z={z} yaw={[0.13, -0.12, Math.PI, 2.81][i]} lit={i !== 1} />
      ))}
      <group name="bench-string-lights" position={[bench.x, 0, bench.z]} rotation-y={BENCH_YAW}>
        {BENCH_LIGHT_LOCAL_POSTS.map(({ x, z }, i) => (
          <LanternPost key={x} x={x} z={z} yaw={i === 0 ? 0.27 : 2.85} lit={i === 0} />
        ))}
        <mesh>
          <tubeGeometry args={[benchCable, 28, 0.021, 5, false]} />
          <meshStandardMaterial color="#81603C" roughness={0.91} />
        </mesh>
        {Array.from({ length: 9 }, (_, i) => {
          const position = benchCable.getPoint((i + 1) / 10);
          position.y -= 0.047;
          return (
            <mesh key={i} position={position}>
              <sphereGeometry args={[0.066, 10, 7]} />
              <meshBasicMaterial color="#FFE1A1" toneMapped={false} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}
function Log({ x, z, yaw, y = 0.19, length = 0.88, radius = 0.14 }: {
  x: number; z: number; yaw: number; y?: number; length?: number; radius?: number;
}) {
  return (
    <group position={[x, y, z]} rotation-y={yaw}>
      <mesh rotation-z={Math.PI / 2} castShadow>
        <cylinderGeometry args={[radius, radius * 1.09, length, 9]} />
        <meshStandardMaterial color="#78513C" roughness={0.95} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position-x={side * (length / 2 + 0.002)} rotation-y={side * Math.PI / 2}>
          <circleGeometry args={[radius * 0.83, 10]} />
          <meshStandardMaterial color="#C09977" roughness={0.92} />
        </mesh>
      ))}
    </group>
  );
}

function Campfire() {
  const { x, z } = SCENE_LANDMARKS.campfire;
  const flame = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (flame.current) {
      flame.current.scale.set(1 + Math.sin(t * 9.5) * 0.09, 1 + Math.sin(t * 8) * 0.18, 1);
      flame.current.rotation.z = Math.sin(t * 4.2) * 0.16;
    }
    if (light.current) light.current.intensity = 19 + Math.sin(t * 8) * 3.3 + Math.sin(t * 13) * 1.45;
  });
  return (
    <>
      <group name="campfire" position={[x, 0, z]}>
        {Array.from({ length: 10 }, (_, i) => {
          const angle = i * Math.PI / 5;
          return (
            <mesh key={i} position={[Math.cos(angle) * 0.7, 0.115, Math.sin(angle) * 0.7]} scale={[0.24, 0.16, 0.21]} rotation-y={angle} castShadow>
              <dodecahedronGeometry args={[1, 0]} />
              <meshStandardMaterial color={i % 2 ? '#A58D7E' : '#8D7568'} roughness={0.91} />
            </mesh>
          );
        })}
        <Log x={0} z={0} yaw={0.68} />
        <Log x={0} z={0} y={0.25} yaw={-0.87} />
        <group ref={flame} position-y={0.19}>
          <mesh position={[0.015, 0.33, 0]} scale={[0.31, 0.58, 0.27]} rotation-z={0.12}>
            <sphereGeometry args={[1, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.78]} />
            <meshStandardMaterial color="#F9662F" emissive="#FF591F" emissiveIntensity={1.52} />
          </mesh>
          <mesh position={[-0.04, 0.22, 0.135]} scale={[0.174, 0.34, 0.16]}>
            <sphereGeometry args={[1, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.82]} />
            <meshBasicMaterial color="#FFE78E" />
          </mesh>
        </group>
        <pointLight ref={light} position={[0, 0.84, 0.08]} color="#FF9B51" distance={5.6} intensity={19} />
      </group>
      {CAMPFIRE_SEATS.map((seat) => (
        <Log key={seat.x} {...seat} y={0.225} radius={0.23} length={0.91} />
      ))}
    </>
  );
}

function CedarFences() {
  return (
    <group name="snow-topped-fences">
      {VILLAGE_FENCES.map(({ id, x, z, yaw, posts }) => (
        <group key={id} position={[x, 0, z]} rotation-y={yaw}>
          {posts.map((offset, i) => {
            const height = 0.85 + (i % 3) * 0.079;
            return (
              <group key={offset} position-x={offset} rotation-z={Math.sin(i * 2.19) * 0.03}>
                <mesh position-y={height / 2} castShadow>
                  <boxGeometry args={[0.225, height, 0.22]} />
                  <meshStandardMaterial color={wood} roughness={0.89} />
                </mesh>
                <mesh position-y={height} scale={[0.159, 0.10, 0.15]}>
                  <sphereGeometry args={[1, 14, 9]} />
                  <meshStandardMaterial color={snow} roughness={0.96} />
                </mesh>
              </group>
            );
          })}
          {[0.31, 0.59].map((y) => (
            <mesh key={y} position-y={y} castShadow>
              <boxGeometry args={[posts[posts.length - 1] - posts[0], 0.148, 0.116]} />
              <meshStandardMaterial color="#A47755" roughness={0.9} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

const runner = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-1.05, 0.105, 0), new THREE.Vector3(-0.56, 0.092, 0),
  new THREE.Vector3(0.36, 0.10, 0), new THREE.Vector3(0.82, 0.13, 0),
  new THREE.Vector3(1.07, 0.36, 0), new THREE.Vector3(1.04, 0.56, 0),
]);

function GiftSled() {
  const { x, z } = SCENE_LANDMARKS.sled;
  return (
    <group name="gift-sled" position={[x, 0, z]} rotation-y={0.41} scale={0.92}>
      {[-0.33, 0.33].map((side) => (
        <group key={side} position-z={side}>
          <mesh castShadow>
            <tubeGeometry args={[runner, 24, 0.049, 7, false]} />
            <meshStandardMaterial color="#875631" roughness={0.74} />
          </mesh>
          {[-0.61, 0.51].map((foot) => (
            <mesh key={foot} position={[foot, 0.239, 0]}>
              <boxGeometry args={[0.11, 0.25, 0.11]} />
              <meshStandardMaterial color="#925F3E" roughness={0.81} />
            </mesh>
          ))}
        </group>
      ))}
      {[-0.28, -0.09, 0.09, 0.28].map((slat) => (
        <mesh key={slat} position={[0, 0.373, slat]} castShadow>
          <boxGeometry args={[1.76, 0.115, 0.177]} />
          <meshStandardMaterial color="#B88150" roughness={0.8} />
        </mesh>
      ))}
      <GiftBox position={[-0.49, 0.43, -0.04]} color="#BF3652" ribbon="#FFD580" scale={0.79} yaw={0.28} />
      <GiftBox position={[0.22, 0.43, 0.04]} color="#337DA0" ribbon="#F7C671" scale={0.59} yaw={-0.21} />
    </group>
  );
}

function Snowman() {
  const { x, z } = SCENE_LANDMARKS.snowman;
  const snowmanMessage = useGameStore((s) => s.snowmanMessage);
  const setSnowmanMessage = useGameStore((s) => s.setSnowmanMessage);

  useEffect(() => {
    if (!snowmanMessage) return;
    const timer = setTimeout(() => setSnowmanMessage(null), 6000);
    return () => clearTimeout(timer);
  }, [snowmanMessage, setSnowmanMessage]);

  return (
    <group name="snowman" position={[x, 0, z]} rotation-y={-0.26}>
      {snowmanMessage ? (
        <Html position={[0, 2.55, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div
            style={{
              background: 'rgba(255, 255, 255, 0.96)',
              color: '#1b263b',
              padding: '7px 13px',
              borderRadius: '14px',
              fontSize: '13px',
              fontWeight: 600,
              fontFamily: 'system-ui, -apple-system, sans-serif',
              maxWidth: '240px',
              width: 'max-content',
              textAlign: 'center',
              boxShadow: '0 6px 18px rgba(0, 0, 0, 0.25)',
              border: '2px solid #89CFF0',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            }}
          >
            ⛄ {snowmanMessage}
          </div>
        </Html>
      ) : null}
      {[[0.48, 0.54], [0.99, 0.395], [1.46, 0.32]].map(([y, radius]) => (
        <mesh key={y} position-y={y} castShadow>
          <sphereGeometry args={[radius, 16, 12]} />
          <meshStandardMaterial color={snow} roughness={0.95} />
        </mesh>
      ))}
      <mesh position={[0, 1.24, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.292, 0.072, 10, 16]} />
        <meshStandardMaterial color="#CC543D" roughness={0.97} />
      </mesh>
      <mesh position={[0.22, 1.07, 0.285]} rotation-z={-0.28}>
        <boxGeometry args={[0.135, 0.34, 0.07]} />
        <meshStandardMaterial color="#D66744" roughness={0.97} />
      </mesh>
      <group position-y={1.72} rotation-z={-0.12}>
        <mesh castShadow>
          <cylinderGeometry args={[0.37, 0.37, 0.083, 20]} />
          <meshStandardMaterial color="#39313A" roughness={0.88} />
        </mesh>
        <mesh position-y={0.236} castShadow>
          <cylinderGeometry args={[0.245, 0.218, 0.41, 20]} />
          <meshStandardMaterial color="#39313A" roughness={0.88} />
        </mesh>
        <mesh position-y={0.105}>
          <cylinderGeometry args={[0.234, 0.231, 0.087, 20]} />
          <meshStandardMaterial color="#B73E4C" roughness={0.88} />
        </mesh>
      </group>
      <mesh position={[0, 1.438, 0.33]} rotation-x={Math.PI / 2}>
        <coneGeometry args={[0.062, 0.215, 10]} />
        <meshStandardMaterial color="#ED8D42" roughness={0.85} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 0.095, 1.527, 0.298]}>
            <sphereGeometry args={[0.038, 10, 8]} />
            <meshStandardMaterial color="#443541" />
          </mesh>
          <mesh position={[side * 0.46, 1.0, 0.043]} rotation-z={side * -1.11}>
            <cylinderGeometry args={[0.025, 0.037, 0.44, 7]} />
            <meshStandardMaterial color={wood} roughness={0.95} />
          </mesh>
        </group>
      ))}
      {[0.66, 0.91, 1.115].map((y, i) => (
        <mesh key={y} position={[0.01, y, i === 0 ? 0.475 : 0.38]}>
          <sphereGeometry args={[0.045, 9, 7]} />
          <meshStandardMaterial color="#56424A" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}

function SnowyShrubs() {
  const bushes = [[-9.15, -4.08], [-5.16, -4.16], [-11.25, 3.35], [3.9, 9.3], [9.55, 5.0], [9.55, -4.67]];
  return (
    <>
      {bushes.map(([x, z], i) => (
        <group key={x} position={[x, 0.07, z]} scale={0.77 + (i % 3) * 0.16}>
          <mesh scale={[0.61, 0.4, 0.49]} castShadow>
            <dodecahedronGeometry args={[1, 1]} />
            <meshStandardMaterial color="#507252" roughness={0.9} />
          </mesh>
          <mesh position-y={0.205} scale={[0.51, 0.235, 0.42]}>
            <sphereGeometry args={[1, 12, 9]} />
            <meshStandardMaterial color={snow} roughness={0.98} />
          </mesh>
          {[-1, 0, 1].map((j) => (
            <mesh key={j} position={[j * 0.23, 0.23 + (1 - Math.abs(j)) * 0.12, 0.32]}>
              <sphereGeometry args={[0.048, 9, 7]} />
              <meshStandardMaterial color="#BE3D54" roughness={0.68} />
            </mesh>
          ))}
        </group>
      ))}
    </>
  );
}

export const VillageDetails = memo(function VillageDetails() {
  return (
    <>
      <Lanterns />
      <CedarFences />
      <Campfire />
      <Snowman />
      <SnowyShrubs />
      <GiftSled />
      <GiftBox position={[-8.61, 0, -4.34]} color="#BB3B4F" ribbon="#FFCC80" scale={0.8} yaw={0.28} />
      <GiftBox position={[-8.97, 0, -3.97]} color="#C08E52" ribbon="#F9D4A5" scale={0.62} yaw={-0.16} />
      <GiftBox position={[8.54, 0, -4.69]} color="#BE3C53" ribbon="#F8CB7C" scale={0.68} yaw={-0.22} />
    </>
  );
});

export const GoldenMotes = memo(function GoldenMotes() {
  const lights = useRef<THREE.Points>(null);
  const count = 34;
  const positions = useMemo(() => new Float32Array(count * 3), []);
  const glow = useMemo(() => {
    const pixels = new Uint8Array(16 * 16 * 4);
    for (let y = 0; y < 16; y += 1) {
      for (let x = 0; x < 16; x += 1) {
        const index = (y * 16 + x) * 4;
        pixels.set([255, 255, 255, 255 * Math.max(0, 1 - Math.hypot(x - 7.5, y - 7.5) / 7.5) ** 2], index);
      }
    }
    const texture = new THREE.DataTexture(pixels, 16, 16);
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  }, []);
  React.useEffect(() => () => glow.dispose(), [glow]);
  useFrame(({ clock }) => {
    const position = lights.current?.geometry.attributes.position;
    if (!position) return;
    for (let i = 0; i < count; i += 1) {
      const angle = i * 2.39996 + clock.elapsedTime * (i % 2 === 0 ? 0.14 : -0.11);
      const radius = 3.48 + (i % 9) * 0.23 + Math.sin(clock.elapsedTime * 0.65 + i) * 0.16;
      const height = 0.34 + (i % 8) * 0.37 + Math.sin(clock.elapsedTime * 0.92 + i) * 0.22;
      position.setXYZ(i, Math.cos(angle) * radius, height, Math.sin(angle) * radius);
    }
    position.needsUpdate = true;
  });
  return (
    <points ref={lights} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial map={glow} color="#FFC464" size={0.24} opacity={0.9} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  );
});
