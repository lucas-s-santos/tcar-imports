"use client";

import { useMemo } from "react";
import { AdditiveBlending, CanvasTexture } from "three";
import { Billboard } from "@react-three/drei";

// Luz "de teto" em cima de cada carro do hero: uma lâmpada, o cone de luz na névoa
// e a mancha de luz no chão. É tudo desenho (texturas feitas no código), sem luz de verdade:
// cinco holofotes reais deixariam o hero bem mais lento.

const HEIGHT = 7; // altura da lâmpada
const CONE_WIDTH = 4.6; // largura do cone no chão

// Cone de luz: estreito em cima, largo embaixo, com as bordas suaves.
function makeConeTexture() {
  const width = 128;
  const height = 256;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  const image = context.createImageData(width, height);

  for (let y = 0; y < height; y++) {
    const down = y / (height - 1); // 0 em cima, 1 embaixo
    const halfWidth = 0.06 + down * 0.44; // em fração da largura
    const strength = 1 - down * 0.6; // mais forte perto da lâmpada
    for (let x = 0; x < width; x++) {
      const fromCenter = Math.abs(x / (width - 1) - 0.5) / halfWidth;
      const edge = Math.max(0, 1 - fromCenter * fromCenter);
      const index = (y * width + x) * 4;
      image.data[index] = 255;
      image.data[index + 1] = 255;
      image.data[index + 2] = 255;
      image.data[index + 3] = Math.round(255 * edge * strength);
    }
  }
  context.putImageData(image, 0, 0);
  return new CanvasTexture(canvas);
}

// Mancha redonda de luz no chão.
function makePoolTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d")!;
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.5, "rgba(255,255,255,0.35)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}

export default function TopLight() {
  const cone = useMemo(() => makeConeTexture(), []);
  const pool = useMemo(() => makePoolTexture(), []);

  return (
    <group>
      {/* Lâmpada: bem clara, o bloom faz ela brilhar */}
      <mesh position={[0, HEIGHT, 0]}>
        <boxGeometry args={[1.1, 0.05, 0.35]} />
        <meshBasicMaterial color={[3, 2.9, 2.7]} toneMapped={false} />
      </mesh>

      {/* Cone na névoa: sempre virado para a câmera (só gira em volta do eixo vertical) */}
      <Billboard lockX lockZ position={[0, HEIGHT / 2, 0]}>
        <mesh>
          <planeGeometry args={[CONE_WIDTH, HEIGHT]} />
          <meshBasicMaterial
            map={cone}
            color="#fff1dc"
            transparent
            opacity={0.09}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </Billboard>

      {/* Mancha de luz no chão */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <planeGeometry args={[6.4, 6.4]} />
        <meshBasicMaterial
          map={pool}
          color="#fff1dc"
          transparent
          opacity={0.08}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
