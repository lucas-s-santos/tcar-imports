"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { WebGLRenderTarget } from "three";
import { Canvas, useThree } from "@react-three/fiber";
import { PerformanceMonitor, useGLTF, useProgress } from "@react-three/drei";
import { Bloom, EffectComposer, N8AO, Vignette } from "@react-three/postprocessing";
import { cars } from "@/lib/cars";
import type { CarConfig } from "@/lib/configurator";
import { DETAIL_LAYER } from "@/components/car/CarModel";
import HeroCars from "@/components/hero/HeroCars";
import Wordmark from "@/components/hero/Wordmark";
import ShowroomBays from "@/components/showroom/ShowroomBays";
import CameraRig from "./CameraRig";
import GoldArches from "./GoldArches";
import LightBeams from "./LightBeams";
import ReflectiveFloor from "./ReflectiveFloor";
import StudioLights from "./StudioLights";

const BACKGROUND = "#07080a";

// Começa a baixar os 5 modelos ao mesmo tempo, assim que este arquivo carrega.
// Sem isso, eles podem vir um depois do outro.
for (const car of cars) {
  if (car.model) useGLTF.preload(car.model, "/draco/");
}

export type StageCanvasProps = {
  isMobile: boolean;
  active: boolean; // o cenário está na tela (fora dela, o 3D para de desenhar)
  started: boolean;
  onProgress: (progress: number) => void;
  onReady: () => void;
  onEnter: () => void; // clicou no arco dourado
  configs: CarConfig[]; // escolhas do configurador, uma por carro
  spinIndex: number | null; // vaga em que arrastar gira o carro (null = nenhuma)
  configIndex: number | null; // vaga do modo cinema: a câmera gira em volta do carro (null = segue a rolagem)
};

// Repassa para o loader quanto dos arquivos 3D já baixou (0 a 1).
function ProgressReporter({ onProgress }: { onProgress: (progress: number) => void }) {
  const progress = useProgress((state) => state.progress);
  useEffect(() => onProgress(progress / 100), [progress, onProgress]);
  return null;
}

// Roda quando tudo dentro do <Suspense> terminou de carregar.
// Antes de mostrar a cena, compila os shaders de todos os materiais (são uns 50).
// O compileAsync faz isso em paralelo, sem travar a página: o loader continua animando.
// Se a cena fosse desenhada direto, o navegador compilaria um por um e a tela
// congelaria por vários segundos (principalmente no Windows).
function ReadySignal({ onReady }: { onReady: () => void }) {
  const { gl, scene, camera } = useThree();

  useEffect(() => {
    let cancelled = false;

    // A cena é desenhada numa "render target" (por causa do bloom e do chão espelhado),
    // então compilamos nesse mesmo formato. Senão o three.js compilaria tudo de novo depois.
    const target = new WebGLRenderTarget(1, 1);
    gl.setRenderTarget(target);
    const compiling = gl.compileAsync(scene, camera);
    gl.setRenderTarget(null);

    compiling.then(() => {
      target.dispose();
      if (!cancelled) onReady();
    });
    return () => {
      cancelled = true;
    };
  }, [gl, scene, camera, onReady]);

  return null;
}

// O cenário 3D inteiro: hero (carros lado a lado) e showroom (corredor e vagas).
// Ele fica "grudado" na tela enquanto a página rola, e a rolagem move a câmera.
export default function StageCanvas(props: StageCanvasProps) {
  const { isMobile, active, started, onProgress, onReady, onEnter, configs, spinIndex, configIndex } = props;

  // Só começa a desenhar depois que os shaders estiverem compilados (o loader cobre a tela).
  const [compiled, setCompiled] = useState(false);
  const handleCompiled = useCallback(() => {
    setCompiled(true);
    onReady();
  }, [onReady]);

  // Computador fraco: desliga o antialias (MSAA), que custa ~25% do tempo de cada frame.
  const [lowPower, setLowPower] = useState(false);

  return (
    <Canvas
      frameloop={compiled && active ? "always" : "never"}
      dpr={lowPower ? 1 : [1, 1.5]}
      camera={{ position: [0, 5, 40], fov: isMobile ? 52 : 34, near: 0.1, far: 120 }}
      gl={{ antialias: false, powerPreference: "high-performance" }}
      // pan-y: o dedo rola a página na vertical (e gira o carro na horizontal).
      // No modo cinema a página fica travada.
      style={{ touchAction: configIndex === null ? "pan-y" : "none" }}
      onCreated={({ camera }) => camera.layers.enable(DETAIL_LAYER)}
    >
      {/* Mede os fps nos primeiros segundos; se ficar baixo, reduz a qualidade */}
      <PerformanceMonitor onDecline={() => setLowPower(true)} />

      <color attach="background" args={[BACKGROUND]} />
      <fog attach="fog" args={[BACKGROUND, isMobile ? 32 : 24, isMobile ? 72 : 62]} />

      <ProgressReporter onProgress={onProgress} />

      <Suspense fallback={null}>
        <StudioLights />
        <ReflectiveFloor />
        <GoldArches started={started} onEnter={onEnter} />
        <LightBeams isMobile={isMobile} />
        <Wordmark started={started} />
        <HeroCars isMobile={isMobile} started={started} />
        <ShowroomBays isMobile={isMobile} configs={configs} spinIndex={configIndex ?? spinIndex} />
        <ReadySignal onReady={handleCompiled} />
      </Suspense>

      <CameraRig isMobile={isMobile} started={started} spinIndex={spinIndex} configIndex={configIndex} />

      <EffectComposer multisampling={lowPower ? 0 : isMobile ? 2 : 4}>
        {/* Sombra de contato (oclusão de ambiente): escurece onde as peças se encostam,
            como embaixo do carro, entre as rodas e a carroceria e nas grades.
            É o que tira a cara de "plástico" do 3D. Só no computador (no celular pesa). */}
        {!isMobile && !lowPower ? (
          <N8AO halfRes quality="performance" aoRadius={0.6} distanceFalloff={0.5} intensity={2.2} />
        ) : (
          <></>
        )}
        <Bloom mipmapBlur luminanceThreshold={1} intensity={isMobile ? 0.7 : 0.9} />
        {/* Bordas da tela um pouco mais escuras: o olho vai para o meio, como no cinema */}
        <Vignette offset={0.3} darkness={0.55} />
      </EffectComposer>
    </Canvas>
  );
}
