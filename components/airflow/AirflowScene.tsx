"use client";

import { useMemo, useState } from "react";
import { AdditiveBlending, Color } from "three";
import { useFrame } from "@react-three/fiber";
import { cars } from "@/lib/cars";
import Car from "@/components/car/Car";
import CarShadow from "@/components/car/CarShadow";
import { parkedX, useDriveThrough } from "@/components/car/useDriveThrough";
import StudioLights from "@/components/stage/StudioLights";
import Streamlines from "./Streamlines";
import { makePressureMaterial } from "./pressureMaterial";

// Túnel de vento: o carro de lado, as linhas de ar passando por cima dele
// e, no botão, o "mapa de pressão" no lugar da pintura.
// O fundo (número grande e degradê) é HTML, atrás desta cena transparente.

type AirflowSceneProps = {
  active: number;
  pressure: boolean; // mostrar o mapa de pressão em vez da pintura
  isMobile: boolean;
};

// Elipse dourada no chão em volta do carro (como um marcador de plataforma).
function FloorRing() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} scale={[1.25, 0.62, 1]}>
      <ringGeometry args={[3.1, 3.13, 128]} />
      <meshBasicMaterial
        color={new Color(1.2, 0.85, 0.3)}
        transparent
        opacity={0.55}
        blending={AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

// Câmera de lado, um pouco acima do chão. No celular ela fica mais longe
// (a tela é estreita) e o carro fica logo abaixo do número grande.
function SideCamera({ isMobile }: { isMobile: boolean }) {
  useFrame(({ camera }) => {
    if (isMobile) {
      camera.position.set(0, 1.6, 19);
      camera.lookAt(0, 1.6, 0);
    } else {
      camera.position.set(0, 1.5, 12.5);
      camera.lookAt(0, 1.35, 0);
    }
  });
  return null;
}

export default function AirflowScene({ active, pressure, isMobile }: AirflowSceneProps) {
  const groups = useDriveThrough(active);
  const pressureMaterial = useMemo(() => makePressureMaterial(), []);
  // As posições iniciais valem só na montagem; depois quem move os carros é o GSAP.
  const [firstActive] = useState(active);

  return (
    <>
      <StudioLights />
      {/* luz extra do lado da câmera: a lateral do carro fica bem iluminada */}
      <directionalLight position={[3, 5, 9]} intensity={2.2} />
      <Streamlines active={active} />
      <FloorRing />

      {cars.map((car, index) => (
        <group
          key={car.id}
          ref={(group) => {
            groups.current[index] = group;
          }}
          position={[parkedX(index, firstActive), 0, 0]}
        >
          <Car car={car} materialOverride={pressure ? pressureMaterial : null} />
          <CarShadow opacity={pressure ? 0.25 : 1} />
        </group>
      ))}

      <SideCamera isMobile={isMobile} />
    </>
  );
}
