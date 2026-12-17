"use client";

import { useRef } from "react";
import { DoubleSide, type Group, type MeshBasicMaterial } from "three";
import { useFrame } from "@react-three/fiber";
import { TUNNEL_END_Z, hallLightUp } from "@/lib/stage";

// Painéis de luz no teto do salão. Ficam apagados e acendem um depois do outro,
// de perto para longe, quando a câmera chega no fim do túnel.

const ROWS = 7;
const ROW_SPACING = 8;
const HEIGHT = 6.4;
const PANEL_X = 2.4; // distância do meio do corredor
const TILT = 0.12; // inclinação (radianos), virada para o meio
const BRIGHTNESS = 2.2; // aceso: acima de 1, o bloom faz brilhar

const panels = Array.from({ length: ROWS }, (_, row) =>
  [-1, 1].map((side) => ({ row, side, z: TUNNEL_END_Z - 3 - row * ROW_SPACING })),
).flat();

export default function HallLights() {
  const group = useRef<Group>(null);
  const materials = useRef<(MeshBasicMaterial | null)[]>([]);

  useFrame(({ camera }) => {
    // No hero o salão está longe e coberto pela névoa: nem desenha.
    // Na vista de cima do configurador a câmera sobe acima do teto: esconde também.
    group.current!.visible = camera.position.z < 0 && camera.position.y < HEIGHT;

    panels.forEach((panel, index) => {
      const light = BRIGHTNESS * hallLightUp(panel.row);
      materials.current[index]?.color.setRGB(light, light, light * 0.96);
    });
  });

  return (
    <group ref={group}>
      {panels.map((panel, index) => (
        <mesh
          key={index}
          position={[panel.side * PANEL_X, HEIGHT, panel.z]}
          rotation={[Math.PI / 2, panel.side * TILT, 0]}
        >
          <planeGeometry args={[2.6, 1.4]} />
          <meshBasicMaterial
            ref={(material) => {
              materials.current[index] = material;
            }}
            color="black"
            toneMapped={false}
            side={DoubleSide}
          />
        </mesh>
      ))}
    </group>
  );
}
