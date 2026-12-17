"use client";

import { useMemo } from "react";
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { MeshReflectorMaterial } from "@react-three/drei";

// O chão vai da frente do hero até o fim do showroom.
const FLOOR_WIDTH = 80; // metros
const FLOOR_LENGTH = 130;
const FLOOR_CENTER_Z = -32;
const TILE_SIZE = 4; // metros: tamanho de cada placa do piso

// Textura de piso: fundo escuro com as juntas das placas um pouco mais claras.
// Feita no código (canvas), então não precisa baixar nenhuma imagem.
function makeTileTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#0b0c0f";
  context.fillRect(0, 0, 256, 256);
  context.fillStyle = "#121418";
  context.fillRect(0, 0, 256, 2); // junta horizontal
  context.fillRect(0, 0, 2, 256); // junta vertical

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(FLOOR_WIDTH / TILE_SIZE, FLOOR_LENGTH / TILE_SIZE);
  texture.offset.set(0.5, 0.5); // meia placa: assim nenhuma junta passa bem no meio da tela
  texture.anisotropy = 4;
  return texture;
}

// Chão espelhado, como no vídeo de referência:
// - nítido onde o objeto encosta no chão e mais borrado conforme se afasta (depthScale);
// - borrão maior na vertical: o reflexo "escorre", como num piso encerado;
// - a névoa da cena escurece o reflexo ao fundo.
export default function ReflectiveFloor() {
  const tiles = useMemo(() => makeTileTexture(), []);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, FLOOR_CENTER_Z]}>
      <planeGeometry args={[FLOOR_WIDTH, FLOOR_LENGTH]} />
      <MeshReflectorMaterial
        map={tiles}
        resolution={512}
        blur={[120, 520]}
        mixBlur={1}
        mixStrength={60}
        mixContrast={1.15}
        roughness={0.9}
        metalness={0.4}
        depthScale={1.4}
        minDepthThreshold={0.25}
        maxDepthThreshold={1.6}
        envMapIntensity={0.1}
        mirror={0}
      />
    </mesh>
  );
}
