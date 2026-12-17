"use client";

import LazyCanvas from "@/components/three/LazyCanvas";
import CollectionScene from "./CollectionScene";

type CollectionCanvasProps = {
  isMobile: boolean;
  hovered: number | null;
};

export default function CollectionCanvas({ isMobile, hovered }: CollectionCanvasProps) {
  return (
    <LazyCanvas className="absolute inset-0" orthographic camera={{ position: [0, 30, 0], zoom: 60, near: 1, far: 60 }}>
      <CollectionScene isMobile={isMobile} hovered={hovered} />
    </LazyCanvas>
  );
}
