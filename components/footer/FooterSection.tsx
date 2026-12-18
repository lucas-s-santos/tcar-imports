"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { cars } from "@/lib/cars";
import { scrollToSection } from "@/lib/scroll";
import { useIsMobile } from "@/lib/useIsMobile";
import ConceptBadge from "@/components/ConceptBadge";
import Logo from "@/components/Logo";
import RevealText from "@/components/RevealText";
import type { Run } from "./FooterScene";

const FooterCanvas = dynamic(() => import("./FooterCanvas"), { ssr: false });

// Seção 9: footer. Um carro faz drift no escuro e as marcas dos pneus escrevem TCAR
// no chão; quando ele sai, as marcas acendem em dourado. A pessoa pode escolher
// outro carro e desenhar de novo.
export default function FooterSection() {
  const isMobile = useIsMobile();
  const stage = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState<Run>({ id: 0, car: 2 });
  const [drawing, setDrawing] = useState(false);
  const handleFinish = useCallback(() => setDrawing(false), []);

  const draw = useCallback((car: number) => {
    setRun((current) => ({ id: current.id + 1, car }));
    setDrawing(true);
  }, []);

  // A primeira volta acontece sozinha quando o footer está na tela
  // e a cena 3D já apareceu (sceneReady).
  const [sceneReady, setSceneReady] = useState(false);
  const handleReady = useCallback(() => setSceneReady(true), []);
  const started = useRef(false);

  useEffect(() => {
    if (!sceneReady || started.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || started.current) return;
        started.current = true;
        setTimeout(() => draw(2), 300);
        observer.disconnect();
      },
      { threshold: 0.5 },
    );
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, [sceneReady, draw]);

  return (
    <footer id="fim" className="relative bg-ink">
      <div ref={stage} className="relative h-svh min-h-[640px] overflow-hidden">
        <FooterCanvas run={run} isMobile={isMobile} onFinish={handleFinish} onReady={handleReady} />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-linear-to-b from-ink to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%] bg-linear-to-t from-ink via-ink/80 to-transparent" />

        <div className="absolute inset-x-0 top-0 mx-auto max-w-[1400px] px-5 pt-20 md:px-10 md:pt-28">
          <p className="text-[11px] uppercase tracking-[0.35em] text-gold">Assinatura</p>
          <h2 className="font-wide mt-3 text-[2.2rem] leading-[0.95] font-extrabold tracking-tight md:text-6xl">
            <RevealText text="Escrito no asfalto" />
          </h2>
        </div>

        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-[1400px] px-5 pb-8 md:px-10 md:pb-10">
          <div className="flex flex-wrap items-end justify-between gap-5">
            {/* Quem desenha */}
            <div>
              <p className="text-[11px] font-semibold text-white/60">Quem desenha</p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {cars.map((car, index) => (
                  <li key={car.id}>
                    <button
                      type="button"
                      onClick={() => draw(index)}
                      aria-pressed={index === run.car}
                      className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] font-semibold transition-colors hover:border-gold hover:text-gold aria-pressed:border-gold aria-pressed:text-gold md:text-[12px]"
                    >
                      {car.wallName}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => draw(run.car)}
                disabled={drawing}
                className="rounded-full border border-white/25 px-5 py-2.5 text-[13px] font-semibold transition-colors hover:border-gold hover:text-gold disabled:opacity-30"
              >
                Desenhar de novo
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("topo", 2.5)}
                className="rounded-full bg-white px-5 py-2.5 text-[13px] font-semibold text-ink transition-colors hover:bg-gold"
              >
                Voltar ao topo
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Rodapé: logo, selo de conceito e um aviso curto.
          Os créditos dos modelos 3D (CC BY 4.0) voltam aqui antes de publicar. */}
      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 border-t border-white/10 px-5 py-10 text-[12px] text-white/45 md:flex-row md:items-center md:justify-between md:px-10">
        <div className="flex items-center gap-5">
          <Logo className="text-2xl" />
          <ConceptBadge />
        </div>
        <p className="max-w-md">
          Redesign conceito para portfólio, sem ligação com a TCAR Imports nem com as fabricantes. © 2026 Lucas Silva
        </p>
      </div>
    </footer>
  );
}
