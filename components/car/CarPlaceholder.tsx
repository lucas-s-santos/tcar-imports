"use client";

import { RoundedBox } from "@react-three/drei";

// Carro provisório feito de formas simples, usado enquanto o .glb não existe.
// A frente do carro aponta para +X. A pintura se chama "Paint",
// o mesmo nome que vamos procurar no .glb no configurador.

const WHEEL_RADIUS = 0.36;
const wheels: [number, number, number][] = [
  [1.45, WHEEL_RADIUS, 0.88],
  [1.45, WHEEL_RADIUS, -0.88],
  [-1.45, WHEEL_RADIUS, 0.88],
  [-1.45, WHEEL_RADIUS, -0.88],
];

type CarPlaceholderProps = {
  color: string;
};

export default function CarPlaceholder({ color }: CarPlaceholderProps) {
  return (
    <group>
      {/* Carroceria */}
      <RoundedBox args={[4.5, 0.72, 1.95]} radius={0.26} position={[0, 0.62, 0]}>
        <meshPhysicalMaterial
          name="Paint"
          color={color}
          metalness={0.55}
          roughness={0.28}
          clearcoat={1}
          clearcoatRoughness={0.08}
        />
      </RoundedBox>

      {/* Cabine (vidros) */}
      <RoundedBox args={[2.0, 0.48, 1.58]} radius={0.2} position={[-0.3, 1.1, 0]}>
        <meshPhysicalMaterial color="#050608" metalness={0.9} roughness={0.05} />
      </RoundedBox>

      {/* Rodas */}
      {wheels.map((position, index) => (
        <mesh key={index} position={position} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[WHEEL_RADIUS, WHEEL_RADIUS, 0.32, 32]} />
          <meshStandardMaterial color="#0b0b0c" roughness={0.6} />
        </mesh>
      ))}

      {/* Faróis */}
      {[0.62, -0.62].map((z) => (
        <mesh key={z} position={[2.24, 0.74, z]}>
          <boxGeometry args={[0.04, 0.07, 0.5]} />
          <meshBasicMaterial color={[4, 4, 4]} toneMapped={false} />
        </mesh>
      ))}

      {/* Lanterna traseira */}
      <mesh position={[-2.24, 0.78, 0]}>
        <boxGeometry args={[0.04, 0.05, 1.6]} />
        <meshBasicMaterial color={[3, 0.1, 0.1]} toneMapped={false} />
      </mesh>
    </group>
  );
}
