"use client";

import LazyCanvas from "@/components/three/LazyCanvas";
import RaceScene, { type RaceClock } from "./RaceScene";

type RaceCanvasProps = {
  clock: RaceClock;
  isMobile: boolean;
  onReady: () => void;
};

// Arquivo separado para ser carregado só no navegador (next/dynamic com ssr: false).
// preloadMargin: a pista com os cinco carros é montada uma tela e meia antes de
// aparecer, para a corrida já estar pronta quando a pessoa chegar.
export default function RaceCanvas({ clock, isMobile, onReady }: RaceCanvasProps) {
  return (
    <LazyCanvas
      className="absolute inset-0"
      onReady={onReady}
      preloadMargin="150% 0px"
      camera={{ fov: isMobile ? 48 : 32, near: 0.1, far: 120, position: [14, 6.5, 17] }}
    >
      <RaceScene clock={clock} isMobile={isMobile} />
    </LazyCanvas>
  );
}
