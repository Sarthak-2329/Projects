import React, { useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import { faceplate, roundedLoft } from './geometry';
import { brushedMetal, monogram, softShadow } from './textures';
import { useResources } from './useResources';

function Fastener({ x, y }) {
  return (
    <group position={[x, y, 0.153]} rotation={[Math.PI / 2, 0, 0]}>
      <mesh>
        <cylinderGeometry args={[0.086, 0.09, 0.008, 32]} />
        <meshStandardMaterial color="#080809" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.006, 0]}>
        <cylinderGeometry args={[0.064, 0.074, 0.014, 32]} />
        <meshStandardMaterial color="#8d8982" roughness={0.4} metalness={0.9} />
      </mesh>
      <mesh position={[0, 0.014, 0]} rotation={[0, x * y, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 0.003, 6]} />
        <meshStandardMaterial color="#0b0b0b" />
      </mesh>
    </group>
  );
}

export default function MacropadBody() {
  const parts = useMemo(() => ({
    plate: faceplate(),
    base: roundedLoft([
      [4.11, 4.99, 0.32, -0.58], [4.32, 5.19, 0.38, -0.535],
      [4.47, 5.35, 0.43, -0.418], [4.49, 5.37, 0.44, -0.375],
      [4.49, 5.37, 0.44, -0.142], [4.47, 5.35, 0.43, -0.113],
      [4.42, 5.3, 0.41, -0.086], [4.35, 5.23, 0.38, -0.081],
    ]),
    seam: roundedLoft([
      [4.42, 5.3, 0.414, -0.094], [4.45, 5.33, 0.42, -0.079],
      [4.45, 5.33, 0.42, -0.057], [4.42, 5.3, 0.414, -0.05],
    ]),
    grain: brushedMetal(), logo: monogram(), shadow: softShadow(),
  }), []);
  useResources(parts);

  return (
    <group>
      <mesh position={[0.064, -0.078, -0.61]}>
        <planeGeometry args={[6, 7.15]} />
        <meshBasicMaterial map={parts.shadow} transparent opacity={0.94} depthWrite={false} />
      </mesh>
      <mesh geometry={parts.base}>
        <meshStandardMaterial color="#464648" metalness={0.68} roughness={0.36} />
      </mesh>
      <mesh geometry={parts.seam}>
        <meshStandardMaterial color="#dfb77e" roughness={0.28} metalness={0.86} />
      </mesh>
      <RoundedBox args={[4.34, 5.21, 0.1]} position={[0, 0, -0.014]} radius={0.046} smoothness={2}>
        <meshStandardMaterial color="#090a0c" roughness={0.75} />
      </RoundedBox>
      <mesh geometry={parts.plate}>
        <meshStandardMaterial color="#434447" map={parts.grain} roughness={0.49} metalness={0.79} />
      </mesh>
      <mesh position={[-1.45, 2.012, 0.157]}>
        <planeGeometry args={[0.75, 0.75]} />
        <meshBasicMaterial map={parts.logo} transparent depthWrite={false} toneMapped={false} opacity={0.83} />
      </mesh>
      {[-1.95, 1.95].map((x) => [-2.359, 2.359].map((y) => (
        <Fastener key={x + ':' + y} x={x} y={y} />
      )))}
    </group>
  );
}
