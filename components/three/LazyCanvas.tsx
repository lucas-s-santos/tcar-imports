"use client";

import { Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Canvas, useThree, type CanvasProps } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { DETAIL_LAYER } from "@/components/car/CarModel";
import { hasWebGL } from "@/lib/webgl";

// Cena 3D das seções de baixo da página (corrida, números, coleção, test drive, footer).
// Cada seção tem a sua, mas só uma ou duas existem ao mesmo tempo:
// - a cena é criada quando a seção chega perto da tela (meia tela de distância,
//   ou o que a seção pedir em preloadMargin) e destruída quando ela se afasta,
//   liberando a memória da placa de vídeo;
// - ela só desenha enquanto a seção está realmente na tela.
// Os modelos .glb já estão baixados (o hero carregou todos), então a cena monta rápido.

type LazyCanvasProps = Omit<CanvasProps, "children" | "gl"> & {
  gl?: { alpha?: boolean }; // alpha: fundo transparente (o HTML de trás aparece)
  children: ReactNode;
  className?: string;
  fallback?: ReactNode; // o que mostrar se o navegador não tiver WebGL
  onVisibleChange?: (visible: boolean) => void;
  onReady?: () => void; // a cena compilou e apareceu (bom momento para começar animações)
  preloadMargin?: string; // quão longe da tela a cena já é criada (padrão: meia tela)
};

// Antes de mostrar a cena, compila os shaders sem travar a página (igual ao hero)
// e desenha um quadro escondido: é nele que as texturas e os modelos sobem para a
// placa de vídeo. Assim, quando a seção chega na tela, o primeiro quadro já é leve.
function Warmup({ onDone }: { onDone: () => void }) {
  const { gl, scene, camera } = useThree();

  useEffect(() => {
    let cancelled = false;
    gl.compileAsync(scene, camera).then(() => {
      if (cancelled) return;
      gl.render(scene, camera);
      onDone();
    });
    return () => {
      cancelled = true;
    };
  }, [gl, scene, camera, onDone]);

  return null;
}

export default function LazyCanvas({
  children,
  className = "",
  fallback = null,
  onVisibleChange,
  onReady,
  preloadMargin = "50% 0px",
  gl,
  ...canvasProps
}: LazyCanvasProps) {
  const wrapper = useRef<HTMLDivElement>(null);
  const [webgl] = useState(() => typeof window === "undefined" || hasWebGL());
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const [lowPower, setLowPower] = useState(false);
  const onReadyRef = useRef(onReady);
  useEffect(() => {
    onReadyRef.current = onReady;
  });
  // Antialias (MSAA) custa caro em placa de vídeo de notebook com tela grande (~35% dos fps),
  // mas é barato nos celulares. Então: ligado só em telas pequenas.
  const [smallScreen] = useState(() => typeof window !== "undefined" && window.innerWidth < 768);
  const handleReady = useCallback(() => {
    setReady(true);
    onReadyRef.current?.();
  }, []);

  useEffect(() => {
    const element = wrapper.current!;
    // "Perto": até meia tela acima ou abaixo (preloadMargin). "Visível": algum pedaço na tela.
    // Quando a cena é destruída, ela precisa compilar de novo ao voltar (ready = false).
    const nearObserver = new IntersectionObserver(
      ([entry]) => {
        setNear(entry.isIntersecting);
        if (!entry.isIntersecting) setReady(false);
      },
      { rootMargin: preloadMargin },
    );
    const visibleObserver = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    nearObserver.observe(element);
    visibleObserver.observe(element);
    return () => {
      nearObserver.disconnect();
      visibleObserver.disconnect();
    };
  }, [preloadMargin]);

  useEffect(() => onVisibleChange?.(visible), [visible, onVisibleChange]);

  return (
    <div ref={wrapper} className={className}>
      {!webgl
        ? fallback
        : near && (
            <Canvas
              frameloop={visible ? "always" : "never"}
              // 1.25 já fica nítido; mais que isso pesa muito em telas grandes
              dpr={lowPower ? 1 : [1, 1.25]}
              gl={{ antialias: smallScreen && !lowPower, powerPreference: "high-performance", ...gl }}
              onCreated={({ camera }) => camera.layers.enable(DETAIL_LAYER)}
              style={{ opacity: ready ? 1 : 0, transition: "opacity 0.5s ease" }}
              {...canvasProps}
            >
              <PerformanceMonitor onDecline={() => setLowPower(true)} />
              <Suspense fallback={null}>
                {children}
                <Warmup onDone={handleReady} />
              </Suspense>
            </Canvas>
          )}
    </div>
  );
}
