"use client";

import LazyCanvas from "@/components/three/LazyCanvas";
import FooterScene, { type Run } from "./FooterScene";

type FooterCanvasProps = {
  run: Run;
  isMobile: boolean;
  onFinish: () => void;
  onReady: () => void;
};

export default function FooterCanvas({ run, isMobile, onFinish, onReady }: FooterCanvasProps) {
  return (
    <LazyCanvas
      className="absolute inset-0"
      onReady={onReady}
      camera={{ fov: isMobile ? 46 : 34, near: 0.1, far: 110, position: [0, 23, 26] }}
    >
      <FooterScene run={run} isMobile={isMobile} onFinish={onFinish} />
    </LazyCanvas>
  );
}
