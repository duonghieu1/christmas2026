import React, { useEffect, useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { type CharacterId, type PlayerState } from '@our-little-christmas/shared';
import { useGameStore } from '@/store';

interface CharacterPlaceholderProps {
  characterId: CharacterId;
  player: PlayerState;
}

/**
 * Chibi placeholder mesh until Blender GLBs (`hiu.glb`, `be.glb`) are exported
 * into `client/assets/models/`.
 */
export function CharacterPlaceholder({ characterId, player }: CharacterPlaceholderProps) {
  const groupRef = useRef<THREE.Group>(null);
  const bubble = useGameStore((s) => s.chatBubbles[characterId]);
  const clearExpiredBubble = useGameStore((s) => s.clearExpiredBubble);
  const myCharacterId = useGameStore((s) => s.session?.characterId);
  const sittingSeat = useGameStore((s) => (myCharacterId === characterId ? s.sittingSeat : null));

  useEffect(() => {
    if (!bubble) return;
    const remaining = bubble.expiresAt - Date.now();
    if (remaining <= 0) {
      clearExpiredBubble(characterId);
      return;
    }
    const timer = setTimeout(() => clearExpiredBubble(characterId), remaining);
    return () => clearTimeout(timer);
  }, [bubble, characterId, clearExpiredBubble]);
  const bodyRef = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const feet = useRef<THREE.Group>(null);
  const initialPosition = useRef<[number, number, number]>([
    player.position.x, player.position.y, player.position.z,
  ]);
  const initialRotation = useRef<[number, number, number]>([0, player.rotationY, 0]);

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const alpha = 1 - Math.exp(-delta * 12);
    const targetX = sittingSeat ? sittingSeat.x : player.position.x;
    const targetY = sittingSeat ? sittingSeat.y : player.position.y;
    const targetZ = sittingSeat ? sittingSeat.z : player.position.z;
    const targetRotY = sittingSeat ? sittingSeat.rotationY : player.rotationY;

    group.position.x = THREE.MathUtils.lerp(group.position.x, targetX, alpha);
    group.position.y = THREE.MathUtils.lerp(group.position.y, targetY, alpha);
    group.position.z = THREE.MathUtils.lerp(group.position.z, targetZ, alpha);

    // Smooth yaw interpolation
    let diff = targetRotY - group.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    group.rotation.y += diff * alpha;

    const t = state.clock.elapsedTime;
    const walking = !sittingSeat && player.animation === 'walk';
    const hugging = !sittingSeat && player.animation === 'hug';
    const swing = walking ? Math.sin(t * 10) * 0.48 : 0;
    if (bodyRef.current) {
      bodyRef.current.position.y = walking
        ? Math.abs(Math.sin(t * 10)) * 0.08
        : Math.sin(t * 2) * 0.015;
    }
    feet.current?.children.forEach((leg, i) => {
      const legTarget = sittingSeat ? -1.25 : i === 0 ? swing : -swing;
      leg.rotation.x = THREE.MathUtils.lerp(leg.rotation.x, legTarget, alpha);
    });
    [leftArm.current, rightArm.current].forEach((arm, i) => {
      if (!arm) return;
      const side = i === 0 ? -1 : 1;
      arm.rotation.x = THREE.MathUtils.lerp(arm.rotation.x, hugging ? -1.36 : swing * side, alpha);
      arm.rotation.y = THREE.MathUtils.lerp(arm.rotation.y, hugging ? -side * 0.38 : 0, alpha);
    });
  });

  const isHiu = characterId === 'hiu';
  const jacketColor = isHiu ? '#448FD5' : '#EEE2CF';
  const cuffColor = isHiu ? '#2867A3' : '#CDBCA7';
  const bootColor = isHiu ? '#313748' : '#D5C7B7';
  const hairColor = isHiu ? '#392E36' : '#302736';

  return (
    <group
      ref={groupRef}
      position={initialPosition.current}
      rotation={initialRotation.current}
      scale={1.15}
    >
      {bubble ? (
        <Html
          position={[0, 2.05, 0]}
          center
          zIndexRange={[10, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div
            style={{
              background: 'rgba(255, 255, 255, 0.94)',
              color: '#1b263b',
              padding: '6px 12px',
              borderRadius: '14px',
              fontSize: '13px',
              fontWeight: 600,
              fontFamily: 'system-ui, -apple-system, sans-serif',
              maxWidth: '220px',
              width: 'max-content',
              textAlign: 'center',
              boxShadow: '0 4px 14px rgba(0, 0, 0, 0.28)',
              border: '1px solid rgba(255, 213, 128, 0.7)',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            }}
          >
            {bubble.message}
          </div>
        </Html>
      ) : null}
      {[-1, 1].map((side) => (
        <group key={side} ref={side < 0 ? leftArm : rightArm} position={[side * 0.25, 0.69, 0]}>
          <mesh position={[0, -0.15, 0]} castShadow>
            <capsuleGeometry args={[0.106, 0.2, 5, 14]} />
            <meshStandardMaterial color={jacketColor} roughness={0.75} />
          </mesh>
          <mesh position={[0, -0.34, 0]}>
            <sphereGeometry args={[0.077, 10, 10]} />
            <meshStandardMaterial color={cuffColor} roughness={0.86} />
          </mesh>
        </group>
      ))}
      <group ref={bodyRef}>
        <group ref={feet}>
          {[-1, 1].map((side) => (
            <group key={side} position={[side * 0.13, 0.35, 0]}>
              <mesh position-y={-0.115} castShadow>
                <capsuleGeometry args={[0.09, 0.115, 6, 14]} />
                <meshStandardMaterial color="#2D3348" roughness={0.9} />
              </mesh>
              <mesh position={[0, -0.263, 0.055]} scale={[0.108, 0.088, 0.158]} castShadow>
                <sphereGeometry args={[1, 16, 10]} />
                <meshStandardMaterial color={bootColor} roughness={0.84} />
              </mesh>
            </group>
          ))}
        </group>
        {[0.44, 0.58, 0.72].map((y, i) => (
          <mesh key={y} position={[0, y, 0]} scale={[0.255 - i * 0.004, 0.134, 0.201]} castShadow>
            <sphereGeometry args={[1, 20, 12]} />
            <meshStandardMaterial color={jacketColor} roughness={0.76} />
          </mesh>
        ))}
        <mesh position={[0, 0.585, 0.198]}>
          <boxGeometry args={[0.022, 0.37, 0.023]} />
          <meshStandardMaterial color={cuffColor} roughness={0.88} />
        </mesh>
        <mesh rotation-x={Math.PI / 2} position={[0, 0.83, 0]}>
          <torusGeometry args={[0.191, 0.067, 10, 24]} />
          <meshStandardMaterial color={jacketColor} roughness={0.83} />
        </mesh>
        <mesh position={[0, 1.195, -0.08]} scale={[0.371, 0.385, 0.326]} castShadow>
          <sphereGeometry args={[1, 24, 20]} />
          <meshStandardMaterial color={hairColor} roughness={0.79} />
        </mesh>
        <mesh position={[0, 1.18, 0.077]} scale={[0.339, 0.326, 0.303]} castShadow>
          <sphereGeometry args={[1, 24, 20]} />
          <meshStandardMaterial color="#FFE1C8" roughness={0.75} />
        </mesh>
        {[-1, 1].map((side) => (
          <group key={side}>
            <mesh position={[side * 0.165, 1.145, 0.34]} scale={[0.059, 0.035, 0.014]}>
              <sphereGeometry args={[1, 12, 8]} />
              <meshStandardMaterial color="#E89291" roughness={0.9} />
            </mesh>
            <mesh position={[side * 0.119, 1.235, 0.353]} scale={[0.053, 0.067, 0.029]}>
              <sphereGeometry args={[1, 14, 10]} />
              <meshStandardMaterial color="#302938" roughness={0.36} />
            </mesh>
            <mesh position={[side * 0.119 - 0.012, 1.255, 0.379]}>
              <sphereGeometry args={[0.014, 8, 8]} />
              <meshBasicMaterial color="#FFFFFF" />
            </mesh>
            {!isHiu && (
              <mesh position={[side * 0.264, 1.12, -0.015]} scale={[0.118, 0.283, 0.222]} rotation-z={side * 0.18}>
                <sphereGeometry args={[1, 16, 12]} />
                <meshStandardMaterial color={hairColor} roughness={0.79} />
              </mesh>
            )}
          </group>
        ))}
        {isHiu ? (
          [-0.2, -0.078, 0.062, 0.195].map((x, index) => (
            <mesh key={x} position={[x, 1.445 + (index % 2) * 0.057, 0.166]} scale={[0.1, 0.187, 0.185]} rotation-z={-0.56} castShadow>
              <sphereGeometry args={[1, 16, 12]} />
              <meshStandardMaterial color={hairColor} roughness={0.77} />
            </mesh>
          ))
        ) : (
          <group position-y={1.49}>
            <mesh scale={[0.358, 0.229, 0.325]} castShadow>
              <sphereGeometry args={[1, 22, 16]} />
              <meshStandardMaterial color="#F1E8D7" roughness={0.98} />
            </mesh>
            <mesh rotation-x={Math.PI / 2} scale={[1, 0.91, 1]}>
              <torusGeometry args={[0.306, 0.058, 10, 24]} />
              <meshStandardMaterial color="#E0D4C2" roughness={0.97} />
            </mesh>
            <mesh position={[0.035, 0.232, -0.095]} castShadow>
              <sphereGeometry args={[0.106, 14, 10]} />
              <meshStandardMaterial color="#F8F0E2" roughness={0.96} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
}
