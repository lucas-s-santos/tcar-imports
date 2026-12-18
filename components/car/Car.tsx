"use client";

import type { Material } from "three";
import type { ThreeElements } from "@react-three/fiber";
import type { Car as CarData } from "@/lib/cars";
import {
  CALIPER_OPTIONS,
  DEFAULT_CONFIG,
  RIM_OPTIONS,
  STRIPE_OPTIONS,
  TINT_OPTIONS,
  paintHex,
  type CarConfig,
} from "@/lib/configurator";
import CarModel from "./CarModel";
import CarPlaceholder from "./CarPlaceholder";

type CarProps = ThreeElements["group"] & {
  car: CarData;
  config?: CarConfig; // escolhas do configurador (cor, faixas, faróis, aros...)
  materialOverride?: Material | null; // troca a aparência do carro inteiro (ex.: mapa de pressão)
};

// Mostra o modelo 3D do carro, ou o placeholder se o .glb ainda não existe.
export default function Car({ car, config = DEFAULT_CONFIG, materialOverride, ...groupProps }: CarProps) {
  const color = paintHex(car, config);

  return (
    <group {...groupProps}>
      {car.model ? (
        <CarModel
          url={car.model}
          color={color}
          stripes={config.stripes}
          stripeColor={STRIPE_OPTIONS[config.stripeColor].hex}
          tint={TINT_OPTIONS[config.tint].opacity}
          headlights={config.headlights}
          finish={config.finish}
          rim={RIM_OPTIONS[config.rim]}
          caliper={CALIPER_OPTIONS[config.caliper]}
          materialOverride={materialOverride}
        />
      ) : (
        <CarPlaceholder color={color} />
      )}
    </group>
  );
}
