"use client";

import { useMemo } from "react";
import { CanvasTexture } from "three";

// Sombra suave embaixo do carro: um degradê redondo desenhado num canvas.
// Bem mais barata que calcular sombra de verdade, e no chão escuro fica igual.
function makeShadowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d")!;
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(0,0,0,0.85)");
  gradient.addColorStop(0.6, "rgba(0,0,0,0.45)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}

type CarShadowProps = {
  opacity?: number;
};

// O carro aponta para +X: a sombra é mais comprida nesse eixo.
export default function CarShadow({ opacity = 1 }: CarShadowProps) {
  const texture = useMemo(() => makeShadowTexture(), []);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} renderOrder={-1}>
      <planeGeometry args={[6.2, 3.2]} />
      <meshBasicMaterial map={texture} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
}
