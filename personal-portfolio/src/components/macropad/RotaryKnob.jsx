import React, { useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import { dial } from './macropadConfig';
import { knurledGrip } from './geometry';
import { softShadow, turnedMetal } from './textures';
import { useResources } from './useResources';

function Disc({ radius, z, height, color, metalness = 0.8 }) {
  return (
    <mesh position={[0, 0, z]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[radius, radius, height, 80]} />
      <meshStandardMaterial color={color} roughness={0.34} metalness={metalness} />
    </mesh>
  );
}

export default function RotaryKnob({ light, active }) {
  const parts = useMemo(() => ({ grip: knurledGrip(), top: turnedMetal(), shadow: softShadow() }), []);
  useResources(parts);
  const angle = (dial.defaultValue - light) / 100 * dial.sweep;
  return (
    <group position={[dial.x, dial.y, 0.157]}>
      <mesh position={[0.035, -0.065, 0]}>
        <circleGeometry args={[0.8, 64]} />
        <meshBasicMaterial map={parts.shadow} transparent opacity={0.65} depthWrite={false} />
      </mesh>
      <Disc radius={0.559} height={0.04} z={0.025} color="#080809" metalness={0.2} />
      <mesh position={[0, 0, 0.04]}>
        <torusGeometry args={[0.544, 0.014, 8, 80]} />
        <meshStandardMaterial color="#ba9566" roughness={0.4} metalness={0.79} />
      </mesh>
      <Disc radius={0.464} height={0.08} z={0.073} color="#181716" />
      <group rotation={[0, 0, angle]}>
        <Disc radius={0.494} height={0.34} z={0.273} color="#bb925a" />
        <mesh geometry={parts.grip} position={[0, 0, 0.114]}>
          <meshStandardMaterial color="#eac68b" metalness={0.85} roughness={0.33} />
        </mesh>
        <mesh position={[0, 0, 0.438]}>
          <torusGeometry args={[0.477, 0.021, 10, 96]} />
          <meshStandardMaterial color="#ffe1ad" metalness={0.85} roughness={0.24} />
        </mesh>
        <mesh position={[0, 0, 0.459]}>
          <circleGeometry args={[0.478, 96]} />
          <meshStandardMaterial map={parts.top} color="#ffda9b" roughness={0.42} metalness={0.62}
            emissive="#dca96a" emissiveIntensity={active ? 0.17 : 0.035} />
        </mesh>
        <mesh position={[0, 0, 0.46]}>
          <ringGeometry args={[0.424, 0.431, 96]} />
          <meshStandardMaterial color="#9c7545" metalness={0.8} roughness={0.44} />
        </mesh>
        <RoundedBox args={[0.047, 0.168, 0.015]} radius={0.007} smoothness={2} position={[0, 0.314, 0.463]}>
          <meshStandardMaterial color="#291e16" roughness={0.58} />
        </RoundedBox>
      </group>
    </group>
  );
}
