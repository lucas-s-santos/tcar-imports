"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import Logo from "./Logo";
import { lockScroll } from "@/lib/scroll";

type LoaderProps = {
  progress: number; // 0 a 1: quanto dos modelos 3D já baixou
  ready: boolean; // a cena 3D está pronta para aparecer
  onReveal: () => void; // a cortina começou a abrir: o hero pode animar
  onDone: () => void; // o logo chegou no header: o loader sai da tela
};

const TILT = 18; // inclinação da linha dourada, em % da altura da tela

// Sequência do loader:
// 1. o contorno do carro se desenha conforme os modelos baixam;
// 2. quando a cena está pronta, o nome TCAR aparece;
// 3. o logo voa para o header enquanto uma linha dourada sobe na diagonal e revela o hero.
export default function Loader({ progress, ready, onReveal, onDone }: LoaderProps) {
  const curtainRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<SVGLineElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);
  const drawn = useRef({ value: 0 }); // quanto do carro já foi desenhado (0 a 1)
  const [finished, setFinished] = useState(false);

  // Trava a rolagem enquanto o loader está na tela.
  useEffect(() => {
    lockScroll(true);
  }, []);

  // 1. Desenha o carro acompanhando o progresso (suavizado pelo GSAP).
  useEffect(() => {
    const target = ready ? 1 : progress * 0.9; // os últimos 10% ficam para quando a cena estiver pronta
    gsap.to(drawn.current, {
      value: target,
      duration: 0.8,
      ease: "power2.out",
      overwrite: true,
      onUpdate: () => {
        const value = drawn.current.value;
        logoRef.current?.querySelectorAll("[data-draw]").forEach((line) => {
          (line as SVGElement).style.strokeDashoffset = String(1 - value);
        });
        if (percentRef.current) percentRef.current.textContent = `${Math.round(value * 100)}%`;
      },
    });
  }, [progress, ready]);

  // 2 e 3. Cena pronta: mostra o nome e abre a cortina.
  useEffect(() => {
    if (!ready) return;

    const logo = logoRef.current!;
    const headerLogo = document.getElementById("header-logo")!;
    const wipe = { value: 0 };

    // Move a linha dourada e recorta a cortina na mesma diagonal.
    const updateWipe = () => {
      const left = (1 - wipe.value) * (100 + TILT);
      const right = left - TILT;
      curtainRef.current!.style.clipPath = `polygon(0 0, 100% 0, 100% ${right}%, 0 ${left}%)`;
      lineRef.current!.setAttribute("y1", String(left));
      lineRef.current!.setAttribute("y2", String(right));
    };

    const timeline = gsap.timeline({ delay: 0.9 }); // espera o desenho do carro terminar
    timeline
      .to(logo.querySelectorAll("[data-letters]"), {
        opacity: 1,
        y: 0,
        duration: 0.6,
        stagger: 0.12,
        ease: "power3.out",
      })
      .to(logo.querySelector("[data-caption]"), { opacity: 0, duration: 0.3 }, "<")
      .add(() => {
        // Calcula onde o logo do header está e voa até lá.
        const from = logo.querySelector("[data-logo]")!.getBoundingClientRect();
        const to = headerLogo.getBoundingClientRect();
        gsap.to(logo.querySelector("[data-logo]"), {
          x: to.left - from.left,
          y: to.top - from.top,
          scale: to.width / from.width,
          transformOrigin: "0 0",
          duration: 1.1,
          ease: "power3.inOut",
        });
        onReveal();
      }, "+=0.35")
      .to(wipe, { value: 1, duration: 1.2, ease: "power2.inOut", onUpdate: updateWipe }, "<")
      .add(() => {
        lockScroll(false);
        setFinished(true);
        onDone();
      });

    return () => {
      timeline.kill();
    };
  }, [ready, onReveal, onDone]);

  if (finished) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-50">
      {/* Cortina escura, recortada na diagonal durante a revelação */}
      <div ref={curtainRef} className="pointer-events-auto absolute inset-0 bg-ink" />

      {/* Linha dourada da revelação */}
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        <line
          ref={lineRef}
          x1="0"
          y1={100 + TILT}
          x2="100"
          y2={100}
          stroke="#c9a227"
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {/* Logo + legenda */}
      <div ref={logoRef} className="absolute inset-0 flex flex-col items-center justify-center gap-6">
        <div data-logo className="loader-logo">
          <Logo className="text-5xl md:text-7xl" />
        </div>
        <p data-caption className="text-[11px] uppercase tracking-[0.35em] text-smoke">
          Preparando o showroom · <span ref={percentRef}>0%</span>
        </p>
      </div>
    </div>
  );
}
