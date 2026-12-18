"use client";

import { useState } from "react";
import { useFrame } from "@react-three/fiber";
import { cars } from "@/lib/cars";
import { DEFAULT_CONFIG } from "@/lib/configurator";
import Car from "@/components/car/Car";
import CarShadow from "@/components/car/CarShadow";
import { parkedX, useDriveThrough } from "@/components/car/useDriveThrough";
import StudioLights from "@/components/stage/StudioLights";

// O carro do test drive, de frente-lado (3/4), na frente da parede colorida (HTML).
// Trocar de carro: o atual sai pela frente e o novo chega por trás (useDriveThrough).
// Os carros andam dentro de um grupo girado, então "para a frente" é a direção do carro.

type TestDriveSceneProps = {
  active: number;
  colorIndex: number; // cor escolhida no passe, só para o carro ativo
  isMobile: boolean;
};

const HEADING = -0.42; // giro do carro: a frente aponta para a direita e um pouco para a câmera

function Camera({ isMobile }: { isMobile: boolean }) {
  useFrame(({ camera }) => {
    if (isMobile) {
      camera.position.set(0, 1.3, 7.8);
      camera.lookAt(0, 0.55, 0);
    } else {
      camera.position.set(0, 1.5, 11.5);
      camera.lookAt(0, 1.25, 0);
    }
  });
  return null;
}

export default function TestDriveScene({ active, colorIndex, isMobile }: TestDriveSceneProps) {
  const groups = useDriveThrough(active);
  const [firstActive] = useState(active);

  return (
    <>
      <StudioLights />
      <group rotation={[0, HEADING, 0]}>
        {cars.map((car, index) => (
          <group
            key={car.id}
            ref={(group) => {
              groups.current[index] = group;
            }}
            position={[parkedX(index, firstActive), 0, 0]}
          >
            <Car car={car} config={{ ...DEFAULT_CONFIG, paint: car.colors[index === active ? colorIndex : 0].hex }} />
            <CarShadow />
          </group>
        ))}
      </group>
      <Camera isMobile={isMobile} />
    </>
  );
}
