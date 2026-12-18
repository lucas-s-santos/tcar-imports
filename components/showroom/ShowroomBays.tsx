"use client";

import { cars } from "@/lib/cars";
import type { CarConfig } from "@/lib/configurator";
import Bay from "./Bay";
import BayLight from "./BayLight";
import HallLights from "./HallLights";

type ShowroomBaysProps = {
  isMobile: boolean;
  configs: CarConfig[]; // escolhas do configurador, uma por carro
  spinIndex: number | null; // vaga em que o carro segue o arrastar (null = nenhuma)
};

// O salão depois do túnel: luzes do teto e uma vaga por carro.
export default function ShowroomBays({ isMobile, configs, spinIndex }: ShowroomBaysProps) {
  return (
    <group>
      <HallLights />
      {cars.map((car, index) => (
        <Bay
          key={car.id}
          car={car}
          index={index}
          isMobile={isMobile}
          config={configs[index]}
          spinning={spinIndex === index}
        />
      ))}
      <BayLight />
    </group>
  );
}
