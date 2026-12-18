"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { cars } from "@/lib/cars";
import { formatSeconds } from "@/lib/race";
import {
  FALL_ORDER,
  activeSlot,
  gaugeAngle,
  hasMarked,
  needleSpeed,
  type SpeedScroll,
} from "@/lib/speedometer";
import { useIsMobile } from "@/lib/useIsMobile";
import RevealText from "@/components/RevealText";
import Gauge from "./Gauge";

const SpeedCanvas = dynamic(() => import("./SpeedCanvas"), { ssr: false });

// Seção 6: o velocímetro que cai.
// A seção é bem alta e o conteúdo fica preso na tela (sticky) enquanto ela rola.
// Rolando, os carros caem um de cada vez pelo meio do mostrador: quando um chega
// no meio, o ponteiro sobe até a velocidade máxima dele e deixa uma marca colorida.
// O número 0 a 1 da rolagem (scroll.progress) é lido pelo 3D e pelo mostrador.
export default function SpeedSection() {
  const isMobile = useIsMobile();
  const section = useRef<HTMLElement>(null);
  const [scroll] = useState<SpeedScroll>(() => ({ progress: 0 })); // o mesmo objeto a vida toda
  const [slot, setSlot] = useState(0);
  const car = cars[FALL_ORDER[slot]];

  // Partes atualizadas a cada frame, direto no HTML/SVG.
  const needle = useRef<SVGGElement>(null);
  const arc = useRef<SVGPathElement>(null);
  const marks = useRef<(SVGGElement | null)[]>([]);
  const readout = useRef<HTMLSpanElement>(null);
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const details = useRef<HTMLDivElement>(null);

  // A cada frame: mede a rolagem da seção e move o ponteiro, o arco e as marcas.
  useEffect(() => {
    let shown = 0; // velocidade mostrada: corre atrás da certa, para o ponteiro ter "peso"
    let lastSlot = -1;

    const update = () => {
      const box = section.current!.getBoundingClientRect();
      const scrollable = box.height - window.innerHeight;
      scroll.progress = Math.min(Math.max(-box.top / scrollable, 0), 1);

      shown += (needleSpeed(scroll.progress) - shown) * 0.2;
      needle.current!.setAttribute("transform", `rotate(${gaugeAngle(shown)} 500 500)`);
      arc.current!.style.strokeDashoffset = String(1 - shown / 360);
      readout.current!.textContent = String(Math.round(shown));

      FALL_ORDER.forEach((_, index) => {
        const marked = hasMarked(scroll.progress, index);
        marks.current[index]?.setAttribute("opacity", marked ? "1" : "0");
        rows.current[index]?.setAttribute("data-marked", String(marked));
      });

      const current = activeSlot(scroll.progress);
      if (current !== lastSlot) {
        lastSlot = current;
        setSlot(current); // o React só entra quando muda o carro da vez
      }
    };

    gsap.ticker.add(update);
    return () => gsap.ticker.remove(update);
  }, [scroll]);

  // O texto do carro da vez entra de baixo para cima quando ele muda.
  useEffect(() => {
    const tween = gsap.fromTo(
      details.current!.children,
      { y: 28, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.6, stagger: 0.06, ease: "power3.out" },
    );
    return () => {
      tween.kill();
    };
  }, [slot]);

  return (
    <section
      ref={section}
      id="numeros"
      className="relative h-[540svh] bg-[radial-gradient(ellipse_at_50%_50%,#14110a_0%,#08080a_55%,#050506_100%)]"
      aria-label="Velocidade máxima de cada carro"
    >
      <div className="sticky top-0 h-svh min-h-[600px] overflow-hidden">
        {/* Mostrador: um quadrado no meio da tela */}
        <div className="absolute top-1/2 left-1/2 size-[min(96vw,80svh)] -translate-x-1/2 -translate-y-1/2 md:size-[min(78svh,62vw)]">
          <Gauge needle={needle} arc={arc} marks={marks} />

          {/* número digital, na abertura de baixo do mostrador */}
          <p className="absolute inset-x-0 bottom-[3%] text-center leading-none" aria-hidden="true">
            <span ref={readout} className="font-wide text-[13vw] font-extrabold tracking-tighter tabular-nums md:text-[9svh]">
              0
            </span>
            <span className="ml-2 text-sm text-gold md:text-base">km/h</span>
          </p>
        </div>

        <SpeedCanvas scroll={scroll} isMobile={isMobile} />

        <div className="pointer-events-none relative mx-auto flex h-full max-w-[1400px] flex-col justify-between px-5 pt-20 pb-6 md:px-10 md:pt-28 md:pb-10">
          {/* Título */}
          <div>
            <p className="text-[11px] uppercase tracking-[0.35em] text-gold">Velocidade máxima</p>
            <h2 className="font-wide mt-3 text-[2.4rem] leading-[0.95] font-extrabold tracking-tight md:text-6xl">
              <RevealText text="Pé no fundo" />
            </h2>
          </div>

          <div className="flex items-end justify-between gap-6">
            {/* O carro da vez */}
            <div ref={details} className="max-w-xs" aria-live="polite">
              <p className="text-[11px] font-semibold tracking-[0.25em] text-gold uppercase">{car.brand}</p>
              <h3 className="font-wide mt-1 text-3xl leading-[0.95] font-extrabold tracking-tight md:text-5xl">
                <RevealText key={car.id} text={car.name} />
              </h3>
              <p className="mt-3 text-[13px] text-white/60">
                <strong className="font-semibold text-white">{car.topSpeed} km/h</strong> ·{" "}
                {car.powerCv.toLocaleString("pt-BR")} cv · 0 a 100 em {formatSeconds(car.zeroToHundred)} s
              </p>
              <p className="mt-1 hidden text-[13px] text-white/45 md:block">
                {car.highlight.label}: {car.highlight.value} {car.highlight.unit}
              </p>
            </div>

            {/* Placar: cada carro aparece quando cravar a marca dele */}
            <ol className="hidden w-64 md:block" aria-label="Velocidade máxima de cada carro">
              {FALL_ORDER.map((carIndex, index) => {
                const option = cars[carIndex];
                return (
                  <li
                    key={option.id}
                    ref={(element) => {
                      rows.current[index] = element;
                    }}
                    data-marked="false"
                    className={`flex items-center justify-between border-b border-white/10 py-2 text-[13px] transition-opacity duration-500 data-[marked=false]:opacity-15 ${
                      index === slot ? "text-white" : "text-white/55"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="size-2 rounded-full" style={{ background: option.wallColor }} />
                      {option.name}
                    </span>
                    <span className="font-wide font-extrabold tabular-nums">{option.topSpeed}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
