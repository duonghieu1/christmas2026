import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';

/** Creates a smooth radial falloff alpha/color texture (used for snowflakes, halos, ground glows). */
export function createRadialGlowTexture(size = 64, power = 2.1): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const center = (size - 1) / 2;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dist = Math.min(1, Math.hypot(x - center, y - center) / center);
      const alpha = Math.pow(1 - dist, power);
      const idx = (y * size + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = Math.round(alpha * 255);
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

let cachedSoftGlow: THREE.DataTexture | null = null;
function getSharedGlowTexture(): THREE.DataTexture {
  if (!cachedSoftGlow) {
    cachedSoftGlow = createRadialGlowTexture(64, 2.2);
  }
  return cachedSoftGlow;
}

/** Lightweight additive ground light pool decal — zero extra PointLight cost. */
export function GroundGlow({
  position,
  radius = 1.6,
  color = '#FFBA66',
  opacity = 0.28,
  scaleX = 1,
  scaleZ = 1,
  rotationY = 0,
}: {
  position: [number, number, number];
  radius?: number;
  color?: string;
  opacity?: number;
  scaleX?: number;
  scaleZ?: number;
  rotationY?: number;
}) {
  const texture = useMemo(() => getSharedGlowTexture(), []);
  return (
    <mesh
      position={position}
      rotation={[-Math.PI / 2, 0, rotationY]}
      scale={[radius * scaleX, radius * scaleZ, 1]}
      renderOrder={1}
    >
      <planeGeometry args={[2, 2]} />
      <meshBasicMaterial
        map={texture}
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </mesh>
  );
}

/** Soft twilight gradient dome: serene slate-blue sky fading to dusty lavender-rose mist. */
export function TwilightSkyDome() {
  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color('#6F82A6') },
        uMid: { value: new THREE.Color('#AEB4C8') },
        uHorizon: { value: new THREE.Color('#DFCBCB') },
        uBottom: { value: new THREE.Color('#8A849F') },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        uniform vec3 uBottom;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = h >= 0.0
            ? mix(mix(uHorizon, uMid, smoothstep(0.0, 0.35, h)), uTop, smoothstep(0.28, 0.9, h))
            : mix(uHorizon, uBottom, smoothstep(0.0, -0.55, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, []);

  useEffect(() => () => material.dispose(), [material]);

  return (
    <mesh material={material} renderOrder={-10}>
      <sphereGeometry args={[85, 32, 24]} />
    </mesh>
  );
}
