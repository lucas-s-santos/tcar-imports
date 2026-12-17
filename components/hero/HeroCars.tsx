"use client";

import { useRef } from "react";
import type { Group } from "three";
import { ContactShadows } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { cars } from "@/lib/cars";
import Car from "@/components/car/Car";
import TopLight from "./TopLight";

type Spot = {
  position: [number, number, number];
  rotation: number; // giro em volta do eixo vertical (radianos)
};

// Ângulos dos carros. -π/2 = de frente para a câmera.
const FACE_LEFT = -2.2; // de frente, virado para a esquerda
const FACE_RIGHT = Math.PI - FACE_LEFT; // o mesmo ângulo, espelhado
const CENTER = -1.85; // o do meio quase de frente, virado só um pouco

// Os carros ficam espelhados dos dois lados do arco: os da esquerda olham para a esquerda,
// os da direita para a direita, e o do meio fica na frente da entrada.
// No celular a tela é estreita, então eles ficam mais juntos e recuam mais ("V" mais fundo).
const SPOTS_DESKTOP: Spot[] = [
  { position: [-10.2, 0, -2.4], rotation: FACE_LEFT },
  { position: [-5, 0, -0.4], rotation: FACE_LEFT },
  { position: [0, 0, 1.4], rotation: CENTER },
  { position: [5, 0, -0.4], rotation: FACE_RIGHT },
  { position: [10.2, 0, -2.4], rotation: FACE_RIGHT },
];

const SPOTS_MOBILE: Spot[] = [
  { position: [-6.2, 0, -7], rotation: FACE_LEFT },
  { position: [-3.4, 0, -2.6], rotation: FACE_LEFT },
  { position: [0, 0, 1.6], rotation: CENTER },
  { position: [3.4, 0, -2.6], rotation: FACE_RIGHT },
  { position: [6.2, 0, -7], rotation: FACE_RIGHT },
];

type HeroCarsProps = {
  isMobile: boolean;
};

// Os 5 carros do hero, cada um com a sua luz de teto.
export default function HeroCars({ isMobile }: HeroCarsProps) {
  const group = useRef<Group>(null);
  const spots = isMobile ? SPOTS_MOBILE : SPOTS_DESKTOP;

  // Quando a câmera já entrou no corredor, os carros do hero ficam para trás:
  // escondemos para não gastar tempo desenhando o que não aparece.
  useFrame(({ camera }) => {
    group.current!.visible = camera.position.z > -22;
  });

  return (
    <group ref={group}>
      {cars.map((car, index) => (
        <group key={car.id} position={spots[index].position}>
          <Car car={car} rotation={[0, spots[index].rotation, 0]} />
          <TopLight />
        </group>
      ))}

      <ContactShadows
        frames={1}
        position={[0, 0.01, 0]}
        scale={28}
        far={2}
        blur={2.4}
        opacity={0.8}
        resolution={isMobile ? 256 : 512}
      />
    </group>
  );
}
