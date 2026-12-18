"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { cars } from "@/lib/cars";
import { ALL_AT_100, RACE_END, formatSeconds, speedAt } from "@/lib/race";
import { useIsMobile } from "@/lib/useIsMobile";
import type { RaceClock } from "./RaceScene";
import RevealText from "@/components/RevealText";

const RaceCanvas = dynamic(() => import("./RaceCanvas"), { ssr: false });

type Phase = "idle" | "lights" | "racing" | "done";

const LIGHT_STEP = 0.2; // segundos entre uma luz de largada e a próxima

// Seção 5: corrida de 0 a 100 km/h.
// A cena 3D é preparada bem antes da seção chegar (RaceCanvas). Quando ela aparece,
// as cinco luzes de largada acendem rápido (como na Fórmula 1) e, quando apagam,
// os carros saem. O relógio da corrida é um número (clock.time)
// animado pelo GSAP; a cena 3D e os números da tela leem esse mesmo número.
export default function RaceSection() {
  const isMobile = useIsMobile();
  const section = useRef<HTMLElement>(null);
  const [clock] = useState<RaceClock>(() => ({ time: 0 })); // o mesmo objeto a vida toda
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [lights, setLights] = useState(0);

  // Elementos que mudam a cada frame: atualizados direto, sem passar pelo React.
  const timers = useRef<(HTMLSpanElement | null)[]>([]); // relógio grande (um no desktop, outro no celular)
  const speeds = useRef<(HTMLSpanElement | null)[]>([]);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const times = useRef<(HTMLSpanElement | null)[]>([]);

  const start = useCallback(() => {
    timeline.current?.kill();
    gsap.set(clock, { time: 0 });
    setPhase("lights");
    setLights(0);

    const race = gsap.timeline();
    // as cinco luzes acendem rápido, uma a cada 0,2 s...
    for (let light = 1; light <= 5; light++) race.call(() => setLights(light), [], light * LIGHT_STEP);
    // ...e todas apagam logo depois (com um tiquinho de suspense aleatório): largada!
    race.call(
      () => {
        setLights(0);
        setPhase("racing");
      },
      [],
      5 * LIGHT_STEP + 0.25 + Math.random() * 0.25,
    );
    race.to(clock, { time: RACE_END, duration: RACE_END, ease: "none" });
    race.call(() => setPhase("done"));
    timeline.current = race;
  }, [clock]);

  // Começa sozinha (uma vez) quando boa parte da seção está na tela
  // e a cena 3D já apareceu.
  const [sceneReady, setSceneReady] = useState(false);
  const handleReady = useCallback(() => setSceneReady(true), []);
  const started = useRef(false);

  useEffect(() => {
    if (!sceneReady) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || started.current) return;
        started.current = true;
        start();
        observer.disconnect();
      },
      { threshold: 0.4 },
    );
    observer.observe(section.current!);
    return () => observer.disconnect();
  }, [sceneReady, start]);

  useEffect(
    () => () => {
      timeline.current?.kill();
    },
    [],
  );

  // A cada frame: relógio grande, velocidade e barra de cada carro.
  // Quando um carro chega a 100 km/h, o tempo dele aparece ao lado.
  useEffect(() => {
    const update = () => {
      const time = clock.time;
      const clockText = formatSeconds(Math.min(time, ALL_AT_100 - 0.3));
      timers.current.forEach((timer) => {
        if (timer) timer.textContent = clockText;
      });
      cars.forEach((car, index) => {
        const speed = speedAt(time, car.zeroToHundred);
        const text = speeds.current[index];
        const bar = bars.current[index];
        const finished = times.current[index];
        if (text) text.textContent = String(Math.round(speed));
        if (bar) bar.style.transform = `scaleX(${speed / 100})`;
        if (finished) finished.style.opacity = speed >= 100 ? "1" : "0";
      });
    };
    gsap.ticker.add(update);
    return () => gsap.ticker.remove(update);
  }, [clock]);

  return (
    <section
      ref={section}
      id="corrida"
      className="relative h-svh min-h-[640px] overflow-hidden bg-ink"
      aria-label="Corrida de 0 a 100 km/h"
    >
      <RaceCanvas clock={clock} isMobile={isMobile} onReady={handleReady} />

      {/* degradês para o texto ler bem por cima do 3D */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-linear-to-b from-ink to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] bg-linear-to-t from-ink via-ink/85 to-transparent md:h-64" />

      <div className="relative mx-auto flex h-full max-w-[1400px] flex-col px-5 pt-20 pb-6 md:px-10 md:pt-28 md:pb-8">
        {/* Título + relógio */}
        <div className="flex items-start justify-between gap-6">
          <div className="max-w-sm">
            <p className="text-[11px] uppercase tracking-[0.35em] text-gold">Arrancada</p>
            <h2 className="font-wide mt-3 text-[2.6rem] leading-[0.95] font-extrabold tracking-tight md:text-7xl">
              <RevealText text="0 a 100" />
            </h2>
            <p className="mt-3 text-[13px] leading-relaxed text-white/55 md:mt-4 md:text-sm">
              Os cinco saem juntos. Cada um chega a 100 km/h no tempo oficial da fábrica.
            </p>
          </div>

          <p className="font-wide hidden text-right leading-none font-extrabold tabular-nums md:block" aria-hidden="true">
            <span
              ref={(element) => {
                timers.current[0] = element;
              }}
              className="text-[7.5rem] tracking-tighter"
            >
              0,0
            </span>
            <span className="ml-1 text-3xl text-gold">s</span>
          </p>
        </div>

        <StartLights lights={lights} phase={phase} />

        {/* Placar: velocidade de cada carro */}
        <div className="mt-auto">
          <p className="font-wide mb-3 leading-none font-extrabold tabular-nums md:hidden" aria-hidden="true">
            <span
              ref={(element) => {
                timers.current[1] = element;
              }}
              className="text-5xl tracking-tighter"
            >
              0,0
            </span>
            <span className="ml-1 text-xl text-gold">s</span>
          </p>

          <ol className="grid gap-x-6 gap-y-1.5 md:grid-cols-5">
            {cars.map((car, index) => (
                <li key={car.id} className="grid grid-cols-[1fr_auto] items-end gap-x-3 md:block">
                  <span className="relative col-span-2 mb-1 block h-[2px] overflow-hidden bg-white/10 md:mb-3 md:h-[3px]">
                    <span
                      ref={(element) => {
                        bars.current[index] = element;
                      }}
                      className="absolute inset-0 origin-left scale-x-0"
                      style={{ background: car.wallColor }}
                    />
                  </span>
                  <span className="text-[12px] leading-tight md:block md:text-[13px]">
                    <strong className="font-semibold">{car.name}</strong>{" "}
                    <span className="hidden text-white/45 md:inline">{car.brand}</span>
                  </span>
                  <span className="text-right md:mt-1.5 md:block md:text-left">
                    <span
                      ref={(element) => {
                        speeds.current[index] = element;
                      }}
                      className="font-wide text-base font-extrabold tabular-nums md:text-3xl"
                    >
                      0
                    </span>
                    <span className="ml-1 text-[11px] text-white/45">km/h</span>
                    <span
                      ref={(element) => {
                        times.current[index] = element;
                      }}
                      className="ml-3 text-[13px] font-semibold text-gold opacity-0 transition-opacity duration-500"
                    >
                      {formatSeconds(car.zeroToHundred)} s
                    </span>
                  </span>
                </li>
            ))}
          </ol>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
            <p className="max-w-xl text-[11px] leading-relaxed text-white/35">
              Tempos de 0 a 100 km/h divulgados por cada fabricante. Entre a largada e os 100 km/h, todos seguem a
              mesma curva de aceleração.
            </p>
            <button
              type="button"
              onClick={start}
              disabled={phase === "lights" || phase === "racing"}
              className="rounded-full border border-white/20 px-5 py-2.5 text-[13px] font-semibold transition-colors hover:border-gold hover:text-gold disabled:opacity-30"
            >
              Correr de novo
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

type StartLightsProps = {
  lights: number; // quantas luzes estão acesas (0 a 5)
  phase: Phase;
};

// As cinco luzes vermelhas da largada. Quando apagam todas, a corrida começa.
function StartLights({ lights, phase }: StartLightsProps) {
  const label = phase === "lights" ? "Prepare-se" : phase === "racing" ? "Valendo!" : phase === "done" ? "Bandeirada" : "Largada";

  return (
    <div className="mt-6 flex items-center gap-4 md:absolute md:top-28 md:left-1/2 md:mt-0 md:-translate-x-1/2 md:flex-col md:gap-3">
      <div className="flex gap-2 rounded-full border border-white/10 bg-black/60 p-2 backdrop-blur" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((light) => (
          <span
            key={light}
            className={`size-4 rounded-full transition-colors duration-150 md:size-5 ${
              light <= lights ? "bg-[#ff2a1a] shadow-[0_0_14px_3px_rgba(255,42,26,0.75)]" : "bg-white/10"
            }`}
          />
        ))}
      </div>
      <p className="text-[11px] uppercase tracking-[0.3em] text-white/50" aria-live="polite">
        {label}
      </p>
    </div>
  );
}
