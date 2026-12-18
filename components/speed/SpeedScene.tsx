"use client";

import { useEffect, useRef } from "react";
import type { Group } from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { cars } from "@/lib/cars";
import { DEFAULT_CONFIG } from "@/lib/configurator";
import { FALL_ORDER, fallHeight, fallPosition, type SpeedScroll } from "@/lib/speedometer";
import Car from "@/components/car/Car";
import StudioLights from "@/components/stage/StudioLights";

// Os cinco carros caindo, um de cada vez, pelo meio do velocímetro.
// O fundo é transparente: o mostrador (SVG) fica atrás, no HTML.

const BASE_ANGLE = -0.55; // de 3/4, com a frente virada para a direita da tela
const SPIN = 1.1; // quanto o carro gira durante a queda inteira
const LOOK_AT_Y = 0.6; // meio da altura do carro

type FallingCarProps = {
  slot: number; // a vez dele na ordem da queda
  scroll: SpeedScroll;
  distance: number; // de quão alto ele cai
};

function FallingCar({ slot, scroll, distance }: FallingCarProps) {
  const car = cars[FALL_ORDER[slot]];
  const group = useRef<Group>(null);

  useFrame(() => {
    const position = fallPosition(scroll.progress, slot);
    const element = group.current!;
    // Fora da vez dele, o carro nem é desenhado.
    element.visible = Math.abs(position) < 1;
    if (!element.visible) return;
    element.position.y = fallHeight(position, distance);
    element.rotation.y = BASE_ANGLE + position * SPIN;
    // inclina um pouco: entra de nariz para cima, sai de nariz para baixo
    element.rotation.z = -0.25 * position ** 3;
  });

  return (
    <group ref={group}>
      <Car car={car} config={{ ...DEFAULT_CONFIG, headlights: true }} />
    </group>
  );
}

function LookAtCar() {
  const camera = useThree((state) => state.camera);
  useEffect(() => camera.lookAt(0, LOOK_AT_Y, 0), [camera]);
  return null;
}

type SpeedSceneProps = {
  scroll: SpeedScroll;
  isMobile: boolean;
};

export default function SpeedScene({ scroll, isMobile }: SpeedSceneProps) {
  return (
    <>
      <StudioLights />
      <LookAtCar />
      {FALL_ORDER.map((carIndex, slot) => (
        <FallingCar key={cars[carIndex].id} slot={slot} scroll={scroll} distance={isMobile ? 9 : 6.5} />
      ))}
    </>
  );
}
