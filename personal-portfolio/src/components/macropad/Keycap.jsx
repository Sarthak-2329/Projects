import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, Color, MathUtils } from 'three';
import { keys } from './macropadConfig';
import { keyGeometry, roundedLoft } from './geometry';
import { innerLight, keyLegend, softShadow } from './textures';
import { useResources } from './useResources';

function Keycap({ item, parts, active, pressed, reduced, light }) {
  const cap = useRef(null);
  const edge = useRef(null);
  const halo = useRef(null);
  const spill = useRef(null);
  const velocity = useRef(0);
  const color = useMemo(() => getComputedStyle(document.documentElement)
    .getPropertyValue('--accent-' + item.accent).trim(), [item]);
  const finish = useMemo(() => ({
    legend: keyLegend(item.icon, color),
  }), [item, color]);
  useResources(finish);
  const tint = useMemo(() => new Color('#292a2e').lerp(new Color(color), 0.07), [color]);

  useFrame(({ invalidate }, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const target = pressed ? -0.178 : 0;
    const position = cap.current.position;
    // Closed-form damped spring, stable even on the first frame after a long idle.
    const offset = position.z - target;
    const frequency = pressed ? 43 : 31;
    const decay = Math.exp(-frequency * dt);
    const impulse = velocity.current + frequency * offset;
    position.z = reduced ? 0 : target + (offset + impulse * dt) * decay;
    velocity.current = (velocity.current - frequency * impulse * dt) * decay;
    const brightness = 0.2 + light * 0.0016 + (pressed ? 0.42 : active ? 0.18 : 0);
    const intensity = reduced ? brightness : MathUtils.damp(edge.current.emissiveIntensity, brightness, 19, dt);
    edge.current.emissiveIntensity = intensity;
    halo.current.opacity = intensity * 0.24;
    spill.current.opacity = intensity * 0.9;
    if (!reduced && (Math.abs(position.z - target) > 0.0002 || Math.abs(intensity - brightness) > 0.001)) {
      invalidate();
    }
  });

  return (
    <group position={[item.x, item.y, 0.115]}>
      <mesh geometry={parts.socket}>
        <meshStandardMaterial color="#07080a" roughness={0.68} />
      </mesh>
      <mesh position={[0.022, -0.047, 0.044]}>
        <planeGeometry args={[2.37, 2.37]} />
        <meshBasicMaterial map={parts.shadow} transparent opacity={0.81} depthWrite={false} />
      </mesh>
      <mesh position={[0, -0.055, 0.048]} renderOrder={1}>
        <planeGeometry args={[2.88, 2.88]} />
        <meshBasicMaterial ref={spill} color={color} map={parts.glow} transparent blending={AdditiveBlending} depthWrite={false} />
      </mesh>
      <group ref={cap}>
        <mesh geometry={parts.core} position={[0, 0, -0.04]}>
          <meshStandardMaterial color={tint} roughness={0.34} metalness={0.42} />
        </mesh>
        <mesh geometry={parts.diffuser}>
          <meshStandardMaterial ref={edge} color={tint} emissive={color} emissiveIntensity={0.28} roughness={0.27} metalness={0.29} />
        </mesh>
        <mesh geometry={parts.shell} renderOrder={2}>
          <meshPhysicalMaterial color={tint} transparent opacity={0.45} roughness={0.2} metalness={0.16}
            clearcoat={1} clearcoatRoughness={0.18} envMapIntensity={1.15} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0, 0.552]} renderOrder={3}>
          <planeGeometry args={[1.5, 1.5]} />
          <meshBasicMaterial ref={halo} color={color} map={parts.glow} transparent blending={AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0, 0.556]} renderOrder={4}>
          <planeGeometry args={[0.92, 0.92]} />
          <meshBasicMaterial map={finish.legend} transparent toneMapped={false} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

export default function KeySet({ active, pressed, reduced, light }) {
  const parts = useMemo(() => ({
    socket: roundedLoft([[1.844, 1.844, 0.25, -0.11], [1.78, 1.78, 0.24, -0.037]]),
    shell: keyGeometry(),
    core: roundedLoft([
      [1.6, 1.6, 0.19, -0.02], [1.608, 1.608, 0.209, 0.17],
      [1.49, 1.49, 0.206, 0.46], [1.39, 1.39, 0.19, 0.509],
      [1.29, 1.29, 0.165, 0.515],
    ]),
    diffuser: roundedLoft([
      [1.62, 1.62, 0.215, 0.08], [1.68, 1.68, 0.22, 0.126],
      [1.679, 1.679, 0.22, 0.155], [1.53, 1.53, 0.19, 0.21],
    ]),
    glow: innerLight(),
    shadow: softShadow(),
  }), []);
  useResources(parts);
  return keys.map((item) => (
    <Keycap key={item.id} item={item} parts={parts} active={active === item.id}
      pressed={pressed === item.id} reduced={reduced} light={light} />
  ));
}
