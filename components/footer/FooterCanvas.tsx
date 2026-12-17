"use client";

import LazyCanvas from "@/components/three/LazyCanvas";
import FooterScene, { type Run } from "./FooterScene";

type FooterCanvasProps = {
  run: Run;
  isMobile: boolean;
  onKnock: (count: number) => void;
  onReady: () => void;
};

export default function FooterCanvas({ run, isMobile, onKnock, onReady }: FooterCanvasProps) {
  return (
    <LazyCanvas
      className="absolute inset-0"
      shadows
      onReady={onReady}
      camera={{ fov: isMobile ? 46 : 34, near: 0.1, far: 80, position: [4.5, 5, 13.5] }}
    >
      <FooterScene run={run} isMobile={isMobile} onKnock={onKnock} />
    </LazyCanvas>
  );
}
