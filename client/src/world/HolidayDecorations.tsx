import React, { memo, useEffect, useMemo, useRef } from 'react';
import { Html, RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { COLORS, SCENE_LANDMARKS } from '@our-little-christmas/shared';
import { useGameStore } from '@/store';
import { GiftBox } from './ChristmasTree';

type Point = [number, number, number];

function SoftBox({ position, size, color, radius = 0.09, tilt = 0 }: {
  position: Point; size: Point; color: string; radius?: number; tilt?: number;
}) {
  return (
    <RoundedBox args={size} radius={radius} smoothness={3} position={position} rotation-z={tilt} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={0.69} />
    </RoundedBox>
  );
}

function SoftBall({ position, scale, color, tilt = 0 }: {
  position: Point; scale: Point; color: string; tilt?: number;
}) {
  return (
    <mesh position={position} scale={scale} rotation-z={tilt} castShadow>
      <sphereGeometry args={[1, 20, 14]} />
      <meshStandardMaterial color={color} roughness={0.67} />
    </mesh>
  );
}

function RoundWindow({ position, size = 0.49 }: { position: Point; size?: number }) {
  return (
    <group position={position} scale={size}>
      <mesh rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[1.07, 1.07, 0.16, 32]} />
        <meshStandardMaterial color="#C85270" />
      </mesh>
      <mesh position-z={0.12}>
        <circleGeometry args={[0.91, 32]} />
        <meshStandardMaterial color="#FFF3BA" emissive="#FFC169" emissiveIntensity={1.4} />
      </mesh>
      <mesh position-z={0.17}>
        <torusGeometry args={[0.97, 0.104, 10, 32]} />
        <meshStandardMaterial color="#E88A8E" />
      </mesh>
      <mesh position-z={0.18}>
        <boxGeometry args={[0.115, 1.77, 0.09]} />
        <meshStandardMaterial color="#D67D7C" />
      </mesh>
      <mesh position-z={0.18}>
        <boxGeometry args={[1.77, 0.115, 0.09]} />
        <meshStandardMaterial color="#D67D7C" />
      </mesh>
    </group>
  );
}

function ChimneySmoke() {
  const smoke = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    smoke.current?.children.forEach((puff, i) => {
      const phase = (clock.elapsedTime * 0.34 + i / 4) % 1;
      puff.position.set(phase * 0.78, phase * 1.45, -phase * 0.25);
      puff.scale.setScalar(0.11 + phase * 0.34);
      const material = (puff as THREE.Mesh).material as THREE.MeshBasicMaterial;
      material.opacity = Math.sin(Math.PI * phase) * 0.24;
    });
  });
  return (
    <group ref={smoke} position={[-1.14, 5.15, -0.52]}>
      {[0, 1, 2, 3].map((puff) => (
        <mesh key={puff}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshBasicMaterial color="#DDE7FF" transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

export const SnowCabin = memo(function SnowCabin() {
  const { x, z } = SCENE_LANDMARKS.cabin;
  const gable = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-2.13, 2.34);
    shape.lineTo(0, 4.69);
    shape.lineTo(2.13, 2.34);
    shape.closePath();
    return shape;
  }, []);
  const gableDepth = useMemo(() => ({ depth: 3.32, bevelEnabled: false }), []);

  return (
    <group name="snow-cabin" position={[x, 0, z]} rotation-y={0.24}>
      <SoftBox position={[0, 1.25, 0]} size={[4.26, 2.5, 3.34]} color="#DD8D83" radius={0.16} />
      <mesh position-z={-1.66} castShadow receiveShadow>
        <extrudeGeometry args={[gable, gableDepth]} />
        <meshStandardMaterial color="#E29A8C" roughness={0.78} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <SoftBox position={[side * 1.18, 3.53, 0]} size={[3.52, 0.3, 3.94]} color="#A93156" radius={0.12} tilt={-side * 0.81} />
          <SoftBox position={[side * 1.21, 3.74, 0]} size={[3.68, 0.42, 4.12]} color="#F7F1FF" radius={0.2} tilt={-side * 0.81} />
          <RoundWindow position={[side * 1.38, 1.43, 1.69]} size={0.53} />
          <group position={[side * 2.145, 1.47, -0.27]} rotation-y={side * Math.PI / 2}>
            <RoundWindow position={[0, 0, 0]} size={0.5} />
          </group>
          {Array.from({ length: 7 }, (_, i) => (
            <mesh key={i} position={[side * (0.3 + i * 0.29), 4.5 - i * 0.31, 2.03]}>
              <sphereGeometry args={[0.063, 8, 8]} />
              <meshBasicMaterial color={i % 2 === 0 ? '#FFE39A' : '#FFB06F'} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
      <RoundWindow position={[0, 3.2, 1.69]} size={0.55} />
      <SoftBox position={[0, 0.99, 1.72]} size={[1.16, 1.79, 0.19]} color="#9F2852" radius={0.22} />
      <SoftBox position={[0, 0.98, 1.83]} size={[0.93, 1.62, 0.12]} color="#CE4366" radius={0.19} />
      <RoundWindow position={[0, 1.34, 1.905]} size={0.23} />
      <SoftBall position={[0.28, 0.76, 1.93]} scale={[0.075, 0.075, 0.055]} color="#FFD27F" />
      <SoftBox position={[0, 0.11, 1.96]} size={[1.46, 0.22, 0.8]} color="#A96960" />
      <SoftBox position={[0, 0.065, 2.35]} size={[1.57, 0.13, 0.46]} color="#BB8472" />
      <group position={[1.89, 0.83, 1.75]} rotation-z={-0.16}>
        <mesh position-y={0.04}>
          <capsuleGeometry args={[0.122, 0.25, 4, 12]} />
          <meshStandardMaterial color="#BB3A4F" roughness={0.94} />
        </mesh>
        <SoftBall position={[0.084, -0.12, 0]} scale={[0.177, 0.11, 0.119]} color="#BB3A4F" />
        <mesh position-y={0.185}>
          <cylinderGeometry args={[0.134, 0.134, 0.09, 16]} />
          <meshStandardMaterial color="#FFF4EB" roughness={0.97} />
        </mesh>
      </group>
      <SoftBox position={[-1.14, 4.12, -0.52]} size={[0.55, 1.68, 0.55]} color="#A73A59" radius={0.085} />
      <SoftBox position={[-1.14, 4.99, -0.52]} size={[0.75, 0.22, 0.73]} color={COLORS.snow} radius={0.1} />
      <ChimneySmoke />
      <pointLight position={[0, 1.58, 2.73]} color="#FFB472" intensity={25} distance={6.5} />
    </group>
  );
});

const cream = '#FFF3DE';
const coat = '#C52542';
const boots = '#402735';

export const SeatedSanta = memo(function SeatedSanta() {
  const { x, z } = SCENE_LANDMARKS.santa;
  const wave = useRef<THREE.Group>(null);
  const santaMessage = useGameStore((s) => s.santaMessage);
  const setSantaMessage = useGameStore((s) => s.setSantaMessage);

  useEffect(() => {
    if (!santaMessage) return;
    const timer = setTimeout(() => setSantaMessage(null), 6000);
    return () => clearTimeout(timer);
  }, [santaMessage, setSantaMessage]);

  useFrame(({ clock }) => {
    if (wave.current) wave.current.rotation.z = -0.38 + Math.sin(clock.elapsedTime * 2.1) * 0.15;
  });

  return (
    <group name="seated-santa" position={[x, 0, z]} rotation-y={-0.17}>
      {santaMessage ? (
        <Html position={[0, 3.85, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div
            style={{
              background: 'rgba(255, 255, 255, 0.96)',
              color: '#1b263b',
              padding: '8px 14px',
              borderRadius: '16px',
              fontSize: '13px',
              fontWeight: 700,
              fontFamily: 'system-ui, -apple-system, sans-serif',
              maxWidth: '280px',
              width: 'max-content',
              textAlign: 'center',
              boxShadow: '0 6px 18px rgba(0, 0, 0, 0.28)',
              border: '2px solid #C52542',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            }}
          >
            🎅 {santaMessage}
          </div>
        </Html>
      ) : null}
      <SoftBox position={[0, 0.36, -0.27]} size={[2.66, 0.65, 2.02]} color="#194C3E" radius={0.21} />
      <SoftBox position={[0, 1.63, -1.02]} size={[2.69, 2.71, 0.61]} color="#91324E" radius={0.27} />
      <SoftBox position={[0, 1.68, -0.7]} size={[2.18, 2.45, 0.26]} color="#A33D56" radius={0.12} />
      <SoftBox position={[0, 0.72, -0.18]} size={[1.88, 0.29, 1.73]} color="#A63B54" radius={0.13} />
      {[-1, 1].map((side) => (
        <group key={side}>
          <SoftBox position={[side * 1.11, 0.94, -0.08]} size={[0.5, 0.91, 1.81]} color="#22634C" radius={0.24} />
          <SoftBall position={[side * 1.11, 1.13, 0.81]} scale={[0.17, 0.17, 0.075]} color="#AD435B" />
          <SoftBall position={[side * 0.52, 0.89, 0.54]} scale={[0.3, 0.25, 0.49]} color={coat} />
          <SoftBall position={[side * 0.58, 0.65, 0.96]} scale={[0.27, 0.26, 0.43]} color={boots} />
        </group>
      ))}
      <SoftBall position={[0, 1.54, 0.04]} scale={[0.94, 0.91, 0.66]} color={coat} />
      <SoftBall position={[0, 1.17, 0.09]} scale={[0.84, 0.147, 0.652]} color={cream} />
      <SoftBall position={[0, 1.48, 0.11]} scale={[0.949, 0.145, 0.635]} color={boots} />
      <SoftBox position={[0, 1.49, 0.738]} size={[0.39, 0.28, 0.087]} color="#FDC556" radius={0.04} />
      <SoftBox position={[0, 1.49, 0.787]} size={[0.246, 0.143, 0.025]} color={boots} radius={0.018} />
      <SoftBall position={[0, 2.46, 0.17]} scale={[0.645, 0.65, 0.53]} color="#FCC8A6" />
      <SoftBall position={[0, 2.12, 0.46]} scale={[0.65, 0.5, 0.425]} color={cream} />
      {[-1, 1].map((side) => (
        <group key={side}>
          <SoftBall position={[side * 0.63, 2.41, 0.24]} scale={[0.145, 0.145, 0.12]} color="#F3A486" />
          <SoftBall position={[side * 0.3, 2.43, 0.623]} scale={[0.116, 0.067, 0.044]} color="#EC8886" />
          <SoftBall position={[side * 0.225, 2.568, 0.664]} scale={[0.047, 0.066, 0.035]} color="#2F2434" />
          <SoftBall position={[side * 0.245, 2.703, 0.627]} scale={[0.116, 0.043, 0.047]} color={cream} tilt={side * -0.22} />
          <SoftBall position={[side * 0.152, 2.385, 0.815]} scale={[0.195, 0.078, 0.095]} color={cream} tilt={side * 0.2} />
        </group>
      ))}
      <SoftBall position={[0, 2.475, 0.743]} scale={[0.124, 0.106, 0.12]} color="#EF9A82" />
      <SoftBall position={[0, 2.97, 0.16]} scale={[0.68, 0.145, 0.551]} color={cream} />
      <SoftBall position={[0.035, 3.28, 0.12]} scale={[0.55, 0.47, 0.43]} color={coat} tilt={0.19} />
      <SoftBall position={[0.405, 3.25, 0.14]} scale={[0.39, 0.23, 0.27]} color={coat} tilt={-0.68} />
      <SoftBall position={[0.68, 3.09, 0.18]} scale={[0.16, 0.16, 0.16]} color={cream} />
      <group ref={wave} position={[-0.69, 1.97, 0.13]}>
        <SoftBall position={[-0.44, 0.19, 0.03]} scale={[0.54, 0.205, 0.22]} color={coat} tilt={-0.32} />
        <SoftBall position={[-0.83, 0.32, 0.04]} scale={[0.15, 0.21, 0.21]} color={cream} />
        <SoftBall position={[-1.01, 0.44, 0.065]} scale={[0.2, 0.24, 0.165]} color={coat} tilt={0.33} />
        <SoftBall position={[-0.87, 0.56, 0.09]} scale={[0.078, 0.116, 0.082]} color={coat} />
      </group>
      <SoftBall position={[0.87, 1.59, 0.18]} scale={[0.248, 0.48, 0.235]} color={coat} tilt={0.48} />
      <SoftBall position={[1.03, 1.31, 0.35]} scale={[0.168, 0.118, 0.175]} color={cream} />
      <SoftBall position={[1.12, 1.25, 0.51]} scale={[0.17, 0.14, 0.2]} color={coat} />
      <GiftBox position={[1.68, 0, -0.15]} color="#C5314F" ribbon="#FBD278" scale={1.21} yaw={0.2} />
      <GiftBox position={[1.35, 0, 1.01]} color="#27836D" ribbon="#FBD278" scale={0.82} yaw={-0.33} />
      <GiftBox position={[-1.59, 0, 0.59]} color="#DCB34F" ribbon="#C52B52" scale={0.96} yaw={0.28} />
      <GiftBox position={[-0.92, 0, 1.32]} color="#357A9B" ribbon="#FBCB76" scale={0.67} yaw={-0.19} />
      <pointLight position={[0, 2.45, 2.3]} color="#FFBD8B" intensity={13} distance={5.5} />
    </group>
  );
});
