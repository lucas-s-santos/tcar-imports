"use client";

import { useRef } from "react";
import type { PointLight } from "three";
import { useFrame } from "@react-three/fiber";
import { cars } from "@/lib/cars";
import { bayFocus, bayPoint, bayWallColors, stageScroll } from "@/lib/stage";

// A única luz "de verdade" do cenário: fica na vaga que a câmera está visitando,
// com a cor da parede, e tinge a lataria do carro e as paredes laterais.
// Entre uma vaga e outra ela apaga e acende de novo na próxima; no hero fica apagada.

const INTENSITY = 45;

// Posição da luz em cada vaga (perto do alto da parede), calculada uma vez.
const positions = cars.map((_, index) => bayPoint(index, [0, 4.6, -3.3]));

export default function BayLight() {
  const light = useRef<PointLight>(null);

  useFrame(() => {
    const { index, focus } = bayFocus(stageScroll.at, cars.length);
    light.current!.position.copy(positions[index]);
    if (bayWallColors[index]) light.current!.color.copy(bayWallColors[index]);
    light.current!.intensity = INTENSITY * focus;
  });

  return <pointLight ref={light} distance={14} decay={2} intensity={0} />;
}
