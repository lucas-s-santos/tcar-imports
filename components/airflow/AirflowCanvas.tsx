"use client";

import LazyCanvas from "@/components/three/LazyCanvas";
import AirflowScene from "./AirflowScene";

type AirflowCanvasProps = {
  active: number;
  pressure: boolean;
  isMobile: boolean;
};

// Fundo transparente (alpha): o número grande, em HTML, aparece atrás do carro.
export default function AirflowCanvas({ active, pressure, isMobile }: AirflowCanvasProps) {
  return (
    <LazyCanvas
      className="absolute inset-0"
      camera={{ fov: isMobile ? 40 : 30, near: 0.1, far: 80, position: [0, 1.5, 12.5] }}
      gl={{ alpha: true }}
    >
      <AirflowScene active={active} pressure={pressure} isMobile={isMobile} />
    </LazyCanvas>
  );
}
