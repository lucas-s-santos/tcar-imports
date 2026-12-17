"use client";

import LazyCanvas from "@/components/three/LazyCanvas";
import TestDriveScene from "./TestDriveScene";

type TestDriveCanvasProps = {
  active: number;
  colorIndex: number;
  isMobile: boolean;
  className?: string;
};

// Fundo transparente: a parede colorida e o nome gigante são HTML, atrás do carro.
export default function TestDriveCanvas({ active, colorIndex, isMobile, className = "" }: TestDriveCanvasProps) {
  return (
    <LazyCanvas
      className={className}
      camera={{ fov: isMobile ? 34 : 30, near: 0.1, far: 80, position: [0, 1.5, 10.5] }}
      gl={{ alpha: true }}
    >
      <TestDriveScene active={active} colorIndex={colorIndex} isMobile={isMobile} />
    </LazyCanvas>
  );
}
