"use client";

import { useEffect, useMemo, useRef } from "react";
import { AdditiveBlending, CanvasTexture, Color, type Group, type MeshBasicMaterial, type OrthographicCamera } from "three";
import { useThree } from "@react-three/fiber";
import gsap from "gsap";
import { cars } from "@/lib/cars";
import { BAY_SIZE, DESKTOP_WIDTH } from "@/lib/collection";
import Car from "@/components/car/Car";
import CarShadow from "@/components/car/CarShadow";
import StudioLights from "@/components/stage/StudioLights";

// A coleção vista de cima: os cinco carros estacionados lado a lado em vagas
// pintadas no chão. A câmera é ortográfica (sem perspectiva), como uma planta baixa.
// - Desktop: carros em fila, de frente para o topo da tela, um por coluna.
// - Celular: carros um embaixo do outro, de frente para a esquerda, um por linha.
// As colunas/linhas de HTML por cima (os botões) têm o mesmo tamanho das vagas.

const BACKGROUND = "#08090b";

// Mancha de luz redonda no chão, embaixo do carro escolhido.
function makeGlowTexture() {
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

// Onde fica cada vaga: no desktop, ao longo do X; no celular, ao longo do Z.
function bayPosition(index: number, isMobile: boolean): [number, number, number] {
  const offset = (index - (cars.length - 1) / 2) * (isMobile ? BAY_SIZE.mobile : BAY_SIZE.desktop);
  return isMobile ? [0, 0, offset] : [offset, 0, 0];
}

// Faixas brancas entre as vagas.
function BayLines({ isMobile }: { isMobile: boolean }) {
  const size = isMobile ? BAY_SIZE.mobile : BAY_SIZE.desktop;
  return (
    <>
      {Array.from({ length: cars.length + 1 }, (_, index) => {
        const offset = (index - cars.length / 2) * size;
        return (
          <mesh
            key={index}
            rotation={[-Math.PI / 2, 0, isMobile ? Math.PI / 2 : 0]}
            position={isMobile ? [0.4, 0.005, offset] : [offset, 0.005, 0.4]}
          >
            <planeGeometry args={[0.07, 5.6]} />
            <meshBasicMaterial color="#9a9ca1" />
          </mesh>
        );
      })}
    </>
  );
}

type ParkedCarProps = {
  index: number;
  isMobile: boolean;
  hovered: number | null;
};

// Um carro na vaga. Quando outro carro está escolhido, este escurece
// (um véu preto por cima); quando ele é o escolhido, acende uma luz no chão.
function ParkedCar({ index, isMobile, hovered }: ParkedCarProps) {
  const car = cars[index];
  const veil = useRef<MeshBasicMaterial>(null);
  const glow = useRef<MeshBasicMaterial>(null);
  const lift = useRef<Group>(null);
  const glowTexture = useMemo(() => makeGlowTexture(), []);
  const glowColor = useMemo(() => new Color(car.wallColor).multiplyScalar(1.4), [car.wallColor]);

  useEffect(() => {
    const chosen = hovered === index;
    const dimmed = hovered !== null && !chosen;
    gsap.to(veil.current!, { opacity: dimmed ? 0.62 : 0, duration: 0.5, ease: "power2.out" });
    gsap.to(glow.current!, { opacity: chosen ? 0.9 : 0, duration: 0.5, ease: "power2.out" });
    gsap.to(lift.current!.scale, { x: chosen ? 1.04 : 1, y: chosen ? 1.04 : 1, z: chosen ? 1.04 : 1, duration: 0.5 });
  }, [hovered, index]);

  return (
    <group position={bayPosition(index, isMobile)}>
      {/* desktop: frente para o topo da tela (-Z); celular: frente para a esquerda (-X) */}
      <group ref={lift} rotation={[0, isMobile ? Math.PI : Math.PI / 2, 0]}>
        <Car car={car} />
        <CarShadow />
      </group>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <planeGeometry args={[7, 7]} />
        <meshBasicMaterial
          ref={glow}
          map={glowTexture}
          color={glowColor}
          transparent
          opacity={0}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* véu que escurece o carro quando outro está escolhido */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 3, 0]}>
        <planeGeometry args={isMobile ? [5.4, BAY_SIZE.mobile - 0.2] : [BAY_SIZE.desktop - 0.2, 5.4]} />
        <meshBasicMaterial ref={veil} color={BACKGROUND} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

// Enquadra as vagas: no desktop as cinco (mais as margens) ocupam a largura toda e ficam no alto da tela;
// no celular ocupam a altura toda e ficam na metade esquerda.
function TopCamera({ isMobile }: { isMobile: boolean }) {
  const get = useThree((state) => state.get);
  const size = useThree((state) => state.size);

  useEffect(() => {
    const camera = get().camera as OrthographicCamera;
    camera.up.set(0, 0, -1); // o "para cima" da tela aponta para -Z
    if (isMobile) {
      camera.zoom = size.height / (cars.length * BAY_SIZE.mobile); // pixels por metro
      const centerX = (0.5 - 0.29) * (size.width / camera.zoom); // carros a 29% da largura
      camera.position.set(centerX, 30, 0);
      camera.lookAt(centerX, 0, 0);
    } else {
      camera.zoom = size.width / DESKTOP_WIDTH;
      const centerZ = (0.5 - 0.34) * (size.height / camera.zoom); // carros a 34% da altura
      camera.position.set(0, 30, centerZ);
      camera.lookAt(0, 0, centerZ);
    }
    camera.updateProjectionMatrix();
  }, [get, size, isMobile]);

  return null;
}

type CollectionSceneProps = {
  isMobile: boolean;
  hovered: number | null;
};

export default function CollectionScene({ isMobile, hovered }: CollectionSceneProps) {
  return (
    <>
      <color attach="background" args={[BACKGROUND]} />
      <StudioLights />
      <BayLines isMobile={isMobile} />
      {cars.map((car, index) => (
        <ParkedCar key={car.id} index={index} isMobile={isMobile} hovered={hovered} />
      ))}
      <TopCamera isMobile={isMobile} />
    </>
  );
}
