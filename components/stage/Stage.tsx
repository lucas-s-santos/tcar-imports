"use client";

import { useEffect, useState } from "react";
import { hasWebGL } from "@/lib/webgl";
import StageCanvas, { type StageCanvasProps } from "./StageCanvas";

// Decide entre o cenário 3D e a imagem de reserva.
// Este componente só roda no navegador (é importado com ssr: false).
export default function Stage(props: StageCanvasProps) {
  const [webgl] = useState(hasWebGL);
  const { onReady } = props;

  // Sem WebGL não há nada para carregar: libera o loader.
  useEffect(() => {
    if (!webgl) onReady();
  }, [webgl, onReady]);

  if (!webgl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/hero-fallback.jpg"
        alt="Cinco supercarros lado a lado em um estúdio escuro com arcos de luz dourada"
        className="h-full w-full object-cover"
      />
    );
  }

  return <StageCanvas {...props} />;
}
