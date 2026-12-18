"use client";

import LazyCanvas from "@/components/three/LazyCanvas";
import type { SpeedScroll } from "@/lib/speedometer";
import SpeedScene from "./SpeedScene";

type SpeedCanvasProps = {
  scroll: SpeedScroll;
  isMobile: boolean;
};

// Arquivo separado para ser carregado só no navegador (next/dynamic com ssr: false).
// Fundo transparente (alpha): o velocímetro, em HTML, aparece atrás dos carros.
// No celular a câmera fica mais longe, para o carro caber na largura da tela.
export default function SpeedCanvas({ scroll, isMobile }: SpeedCanvasProps) {
  return (
    <LazyCanvas
      className="absolute inset-0"
      gl={{ alpha: true }}
      camera={{ fov: isMobile ? 34 : 30, near: 0.1, far: 80, position: isMobile ? [0, 3, 19] : [0, 2.4, 14] }}
    >
      <SpeedScene scroll={scroll} isMobile={isMobile} />
    </LazyCanvas>
  );
}
