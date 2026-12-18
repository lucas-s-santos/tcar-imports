"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { cars } from "@/lib/cars";
import { LETTERS, randomWave } from "@/lib/footer";
import { scrollToSection } from "@/lib/scroll";
import { useIsMobile } from "@/lib/useIsMobile";
import ConceptBadge from "@/components/ConceptBadge";
import Logo from "@/components/Logo";
import type { Run } from "./FooterScene";

const FooterCanvas = dynamic(() => import("./FooterCanvas"), { ssr: false });

// Seção 9: footer. As letras TCAR em 3D e um carro que passa derrubando algumas.
// Cada rodada sorteia um caminho novo (lib/footer.ts). Embaixo: créditos e avisos.
export default function FooterSection() {
  const isMobile = useIsMobile();
  const stage = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState<Run>({ id: 0, car: 2, wave: null });
  const [knocked, setKnocked] = useState(0);
  const handleKnock = useCallback((count: number) => setKnocked(count), []);

  const drive = useCallback((car: number) => {
    setRun((current) => ({ id: current.id + 1, car, wave: randomWave() }));
  }, []);

  const standUp = () => setRun((current) => ({ id: current.id + 1, car: current.car, wave: null }));

  // A primeira passada acontece sozinha quando o footer está na tela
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
        setTimeout(() => drive(2), 500);
        observer.disconnect();
      },
      { threshold: 0.5 },
    );
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, [sceneReady, drive]);

  const title =
    run.wave === null
      ? "Todas de pé"
      : knocked === LETTERS.length
        ? "Strike! As 4 no chão"
        : `${knocked} de ${LETTERS.length} no chão`;

  return (
    <footer id="fim" className="relative bg-ink">
      <div ref={stage} className="relative h-svh min-h-[640px] overflow-hidden">
        <FooterCanvas run={run} isMobile={isMobile} onKnock={handleKnock} onReady={handleReady} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[50%] bg-linear-to-t from-ink via-ink/85 to-transparent" />

        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-[1400px] px-5 pb-8 md:px-10 md:pb-10">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <h2 className="font-wide text-3xl font-extrabold tracking-tight md:text-5xl" aria-live="polite">
              {title}
            </h2>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={run.wave === null ? () => drive(run.car) : standUp}
                className="rounded-full border border-white/25 px-5 py-2.5 text-[13px] font-semibold transition-colors hover:border-gold hover:text-gold"
              >
                {run.wave === null ? "Passar com o carro" : "Levantar as letras"}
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

          {/* Quem dirige */}
          <p className="mt-6 text-[11px] font-semibold text-white/60">Escolha quem passa</p>
          <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-white/10 pt-3 sm:grid-cols-5">
            {cars.map((car, index) => (
              <li key={car.id} className={`border-t-2 pt-2 ${index === run.car ? "border-gold" : "border-transparent"}`}>
                <button
                  type="button"
                  onClick={() => drive(index)}
                  className="font-wide text-left text-[13px] font-extrabold transition-colors hover:text-gold"
                >
                  {car.wallName}
                </button>
              </li>
            ))}
          </ul>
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
