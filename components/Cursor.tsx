"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

// Cursor do desktop: um ponto dourado no lugar do mouse e um anel que vem atrás dele,
// com um pequeno atraso. Sobre botões e links o anel cresce; sobre áreas marcadas com
// data-cursor="Texto" ele cresce mais e mostra o texto (ex.: "Arraste" no 3D).
// No celular (sem mouse) não aparece.
export default function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState("");

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    document.documentElement.classList.add("custom-cursor");

    // quickTo: funções prontas para mover o elemento com uma animação curta.
    const ringX = gsap.quickTo(ring.current, "x", { duration: 0.45, ease: "power3.out" });
    const ringY = gsap.quickTo(ring.current, "y", { duration: 0.45, ease: "power3.out" });
    const dotX = gsap.quickTo(dot.current, "x", { duration: 0.06 });
    const dotY = gsap.quickTo(dot.current, "y", { duration: 0.06 });

    const move = (event: PointerEvent) => {
      ringX(event.clientX);
      ringY(event.clientY);
      dotX(event.clientX);
      dotY(event.clientY);

      // O que está embaixo do mouse?
      // Um botão com data-cursor mostra o texto; um botão comum só faz o anel crescer.
      const target = event.target as Element;
      const area = target.closest<HTMLElement>("[data-cursor]");
      const clickable = target.closest("a, button, [role='button'], label, select");
      const showLabel = area !== null && (clickable === null || clickable === area);
      ring.current!.dataset.state = showLabel ? "label" : clickable ? "hover" : "";
      setLabel(showLabel ? area.dataset.cursor! : "");
      ring.current!.style.opacity = dot.current!.style.opacity = "1";
    };

    // Mouse saiu da janela: esconde.
    const leave = () => {
      ring.current!.style.opacity = dot.current!.style.opacity = "0";
    };

    window.addEventListener("pointermove", move);
    document.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      document.documentElement.classList.remove("custom-cursor");
    };
  }, []);

  return (
    <>
      <div ref={ring} className="cursor-ring" aria-hidden="true">
        <span>{label}</span>
      </div>
      <div ref={dot} className="cursor-dot" aria-hidden="true" />
    </>
  );
}
