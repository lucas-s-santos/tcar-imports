"use client";

import type { Material } from "three";
import type { ThreeElements } from "@react-three/fiber";
import type { Car as CarData } from "@/lib/cars";
import { DEFAULT_CONFIG, type CarConfig } from "@/lib/configurator";
import CarModel from "./CarModel";
import CarPlaceholder from "./CarPlaceholder";

type CarProps = ThreeElements["group"] & {
  car: CarData;
  config?: CarConfig; // escolhas do configurador (cor, faixas, faróis)
  materialOverride?: Material | null; // troca a aparência do carro inteiro (ex.: mapa de pressão)
};

// Mostra o modelo 3D do carro, ou o placeholder se o .glb ainda não existe.
export default function Car({ car, config = DEFAULT_CONFIG, materialOverride, ...groupProps }: CarProps) {
  const color = car.colors[config.color].hex;

  return (
    <group {...groupProps}>
      {car.model ? (
        <CarModel
          url={car.model}
          color={color}
          stripes={config.stripes}
          headlights={config.headlights}
          materialOverride={materialOverride}
        />
      ) : (
        <CarPlaceholder color={color} />
      )}
    </group>
  );
}
