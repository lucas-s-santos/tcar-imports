"use client";

import { useMemo } from "react";
import { AdditiveBlending, CanvasTexture } from "three";

// Feixes de luz verticais no fundo do estúdio.
// Cada feixe tem um tubo fino (que brilha com o bloom) e um halo largo e fraco,
// que imita a luz espalhando na névoa.

const BEAM_HEIGHT = 9;
const BEAM_Z = -10;

// Gradiente vertical: forte embaixo, sumindo em cima.
function makeFadeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 2;
  canvas.height = 256;
  const context = canvas.getContext("2d")!;
  const gradient = context.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, "rgba(255,255,255,0)");
  gradient.addColorStop(0.55, "rgba(255,255,255,0.55)");
  gradient.addColorStop(1, "rgba(255,255,255,1)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 2, 256);
  return new CanvasTexture(canvas);
}

type LightBeamsProps = {
  isMobile: boolean;
};

export default function LightBeams({ isMobile }: LightBeamsProps) {
  const fade = useMemo(() => makeFadeTexture(), []);

  // Posições no eixo X, espelhadas dos dois lados da entrada.
  // No celular ficam entre as lâmpadas dos carros, para não cruzar com elas.
  const offsets = isMobile ? [5.3, 7.9, 9.6] : [4.4, 6.2, 8.4, 11, 14];
  const positions = offsets.flatMap((x) => [x, -x]);

  return (
    <group>
      {positions.map((x) => (
        <group key={x} position={[x, BEAM_HEIGHT / 2, BEAM_Z]}>
          {/* Tubo de luz */}
          <mesh>
            {/* No celular o tubo é mais grosso para não serrilhar */}
            <planeGeometry args={[isMobile ? 0.1 : 0.05, BEAM_HEIGHT]} />
            <meshBasicMaterial
              color={[2.2, 2.2, 2.1]}
              alphaMap={fade}
              transparent
              toneMapped={false}
            />
          </mesh>
          {/* Halo na névoa */}
          <mesh position={[0, 0, 0.05]}>
            <planeGeometry args={[0.7, BEAM_HEIGHT]} />
            <meshBasicMaterial
              color="#ffffff"
              alphaMap={fade}
              transparent
              opacity={0.025}
              blending={AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
