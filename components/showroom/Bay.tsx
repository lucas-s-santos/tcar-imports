"use client";

import { useEffect, useMemo, useRef } from "react";
import { CanvasTexture, Color, MathUtils, SRGBColorSpace, type Group, type MeshBasicMaterial } from "three";
import { Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import gsap from "gsap";
import type { Car as CarData } from "@/lib/cars";
import { wallColorFor, type CarConfig } from "@/lib/configurator";
import { bayPlacement, bayWallColors, configView, hallLightUp } from "@/lib/stage";
import Car from "@/components/car/Car";

// Uma vaga do showroom: o carro numa plataforma giratória, na frente de uma parede
// de luz colorida com o nome dele escrito grande e filetes dourados nas bordas.
// A vaga é aberta dos lados (como no vídeo): assim as paredes coloridas aparecem
// já de dentro do túnel. Tudo em coordenadas "locais" da vaga: carro no (0, 0, 0),
// parede atrás (z negativo), corredor na frente (z positivo).

const WALL_WIDTH = 13;
const WALL_HEIGHT = 6;
const WALL_Z = -3.6;
const CAR_ANGLE = -2.36; // de frente, virado para a esquerda da tela

// Textura da parede de luz: mais clara no meio, mais escura nas bordas,
// com ripas verticais bem suaves. A cor vem de cada carro (wallColor).
function makeWallTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const context = canvas.getContext("2d")!;

  const glow = context.createRadialGradient(128, 70, 10, 128, 70, 170);
  glow.addColorStop(0, "#ffffff");
  glow.addColorStop(1, "#5a5a5a");
  context.fillStyle = glow;
  context.fillRect(0, 0, 256, 128);

  context.fillStyle = "rgba(0,0,0,0.12)";
  for (let x = 0; x < 256; x += 8) context.fillRect(x, 0, 2, 128);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

// Sombra suave embaixo do carro (mais barata que calcular sombra de verdade).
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

const WALL_GLOW = 1.25; // a parede brilha um pouco acima do normal (HDR) para o bloom pegar de leve
const TEXT_LIGHT = new Color(1.25, 1.25, 1.25);
const TEXT_DARK = new Color(0.05, 0.05, 0.06); // na parede branca, o nome fica escuro

type BayProps = {
  car: CarData;
  index: number;
  isMobile: boolean;
  config: CarConfig;
  spinning: boolean; // o carro desta vaga segue o arrastar (configView.spin)
};

export default function Bay({ car, index, isMobile, config, spinning }: BayProps) {
  const group = useRef<Group>(null);
  const turntable = useRef<Group>(null);
  const wallMaterial = useRef<MeshBasicMaterial>(null);
  const textMaterial = useRef<MeshBasicMaterial>(null);
  const { position, rotationY } = bayPlacement(index);

  const wallTexture = useMemo(() => makeWallTexture(), []);
  const shadowTexture = useMemo(() => makeShadowTexture(), []);

  // Cores atuais da parede e do nome. O GSAP anima de uma cor para a outra
  // quando a escolha do configurador muda; o useFrame aplica nos materiais.
  const colors = useRef({ wall: new Color(car.wallColor), text: TEXT_LIGHT.clone() });

  const wallTarget = wallColorFor(car, config);
  useEffect(() => {
    const wall = new Color(wallTarget);
    const text = config.wall === "white" ? TEXT_DARK : TEXT_LIGHT;
    gsap.to(colors.current.wall, { r: wall.r, g: wall.g, b: wall.b, duration: 0.9, ease: "power2.inOut" });
    gsap.to(colors.current.text, { r: text.r, g: text.g, b: text.b, duration: 0.9, ease: "power2.inOut" });
  }, [wallTarget, config.wall]);

  // Nome grande na parede: quanto mais letras, menor a fonte, para caber na largura
  // (no celular a tela é estreita, então o nome ocupa menos parede).
  const textWidth = isMobile ? 7 : 6.6;
  const fontSize = Math.min(2.4, textWidth / (car.wallName.length * 0.95));

  useFrame(({ camera }, delta) => {
    // Só desenha a vaga quando a câmera está perto dela.
    group.current!.visible = Math.abs(camera.position.z - position.z) < 45;

    // A parede acende quando a câmera chega no fim do túnel (uma vaga depois da outra).
    const lit = hallLightUp(index + 3);
    const { wall, text } = colors.current;
    wallMaterial.current!.color.copy(wall).multiplyScalar(WALL_GLOW * lit);
    textMaterial.current?.color.copy(text).multiplyScalar(lit);
    bayWallColors[index] = wall;

    // Plataforma giratória: na vaga em foco segue o arrastar/botões; nas outras volta ao lugar.
    const table = turntable.current!;
    if (!spinning) {
      // Se o carro deu várias voltas (modo cinema), descontamos as voltas inteiras:
      // ele volta pelo caminho mais curto, em vez de desfazer todas elas.
      table.rotation.y = MathUtils.euclideanModulo(table.rotation.y + Math.PI, Math.PI * 2) - Math.PI;
    }
    const spin = spinning ? configView.spin : 0;
    const smooth = 1 - Math.exp(-8 * delta);
    table.rotation.y = MathUtils.lerp(table.rotation.y, spin, smooth);
  });

  return (
    <group ref={group} position={position} rotation={[0, rotationY, 0]}>
      <group ref={turntable}>
        <Car car={car} config={config} rotation={[0, CAR_ANGLE, 0]} />

        {/* Sombra no chão, girada junto com o carro */}
        <mesh rotation={[-Math.PI / 2, 0, CAR_ANGLE]} position={[0, 0.015, 0]}>
          <planeGeometry args={[5.6, 2.8]} />
          <meshBasicMaterial map={shadowTexture} transparent depthWrite={false} />
        </mesh>
      </group>

      {/* Borda dourada da plataforma giratória */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[2.92, 2.97, 96]} />
        <meshBasicMaterial color={[1.1, 0.7, 0.04]} toneMapped={false} />
      </mesh>

      {/* Parede de luz */}
      <mesh position={[0, WALL_HEIGHT / 2, WALL_Z]}>
        <planeGeometry args={[WALL_WIDTH, WALL_HEIGHT]} />
        <meshBasicMaterial ref={wallMaterial} map={wallTexture} color="black" toneMapped={false} />
      </mesh>

      <Text
        font="/fonts/archivo-expanded-800.woff"
        position={[0, WALL_HEIGHT - 1.25, WALL_Z + 0.02]}
        fontSize={fontSize}
        letterSpacing={-0.03}
        anchorX="center"
        anchorY="top"
      >
        {car.wallName}
        <meshBasicMaterial ref={textMaterial} color="black" toneMapped={false} />
      </Text>

      {/* Filetes de luz dourada nas bordas da parede */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[(side * WALL_WIDTH) / 2, WALL_HEIGHT / 2, WALL_Z + 0.03]}>
          <boxGeometry args={[0.06, WALL_HEIGHT, 0.06]} />
          <meshBasicMaterial color={[2.3, 1.45, 0.08]} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}
