"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { cars } from "@/lib/cars";
import { useIsMobile } from "@/lib/useIsMobile";

const AirflowCanvas = dynamic(() => import("./AirflowCanvas"), { ssr: false });

// "9.000" → 9000 (os números usam ponto de milhar)
const toNumber = (value: string) => Number(value.replace(/\./g, ""));

// Seção 6: números grandes com o fluxo de ar.
// Cada carro tem um número de destaque (lib/cars.ts → highlight), escrito enorme
// atrás dele. As linhas de ar passam por cima do carro e desviam do mouse.
export default function AirflowSection() {
  const isMobile = useIsMobile();
  const [active, setActive] = useState(1); // começa no Senna: o número mais "aerodinâmico"
  const [pressure, setPressure] = useState(false);
  const section = useRef<HTMLElement>(null);
  const number = useRef<HTMLSpanElement>(null);
  const details = useRef<HTMLDivElement>(null);
  const car = cars[active];

  // O número conta de 0 até o valor, e o texto do carro entra de baixo para cima.
  // Roda quando o carro muda e na primeira vez que a seção aparece.
  useEffect(() => {
    const target = toNumber(car.highlight.value);
    const counter = { value: 0 };
    const count = gsap.to(counter, {
      value: target,
      duration: 1.6,
      delay: 0.35,
      ease: "power3.out",
      paused: true,
      onUpdate: () => {
        number.current!.textContent = Math.round(counter.value).toLocaleString("pt-BR");
      },
    });
    const enter = gsap.fromTo(
      details.current!.children,
      { y: 24, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.8, stagger: 0.07, delay: 0.4, ease: "power3.out", paused: true },
    );

    // só anima quando a seção está na tela
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        count.play();
        enter.play();
        observer.disconnect();
      },
      { threshold: 0.35 },
    );
    observer.observe(section.current!);
    return () => {
      observer.disconnect();
      count.kill();
      enter.kill();
    };
  }, [car]);

  return (
    <section
      ref={section}
      id="numeros"
      className="relative h-svh min-h-[640px] overflow-hidden bg-[radial-gradient(ellipse_at_50%_45%,#101a2c_0%,#070a12_55%,#050608_100%)]"
      aria-label="Números de cada carro no túnel de vento"
    >
      {/* Número gigante, atrás do carro */}
      <p
        className="font-wide pointer-events-none absolute inset-x-0 top-[24%] text-center leading-none font-extrabold tracking-tighter md:top-[13%]"
        aria-hidden="true"
      >
        <span
          ref={number}
          className="bg-linear-to-b from-white/45 via-white/20 to-white/0 bg-clip-text text-[26vw] text-transparent md:text-[19vw]"
        >
          0
        </span>
      </p>

      <AirflowCanvas active={active} pressure={pressure} isMobile={isMobile} />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%] bg-linear-to-t from-[#050608] via-[#050608]/80 to-transparent" />

      <div className="pointer-events-none relative mx-auto flex h-full max-w-[1400px] flex-col justify-between px-5 pt-20 pb-6 md:px-10 md:pt-28 md:pb-10">
        <div className="flex items-start justify-between">
          <p className="text-[11px] uppercase tracking-[0.35em] text-gold">Túnel de vento</p>
          <p className="hidden text-[11px] text-white/40 md:block">Passe o mouse no ar para mexer nas linhas</p>
        </div>

        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          {/* Texto do carro */}
          <div ref={details} className="max-w-md">
            <p className="text-[13px] text-white/60">
              {car.highlight.label}{" "}
              <strong className="font-semibold text-white">
                {car.highlight.value} {car.highlight.unit}
              </strong>
            </p>
            <h2 className="font-wide mt-2 text-3xl leading-[0.95] font-extrabold tracking-tight md:text-5xl">
              <span className="block text-[0.45em] font-semibold tracking-[0.2em] text-gold uppercase">
                {car.brand}
              </span>
              {car.name}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/55">{car.highlight.text}</p>
          </div>

          {/* Controles */}
          <div className="pointer-events-auto flex flex-col gap-4 md:items-end">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setPressure(!pressure)}
                aria-pressed={pressure}
                className="rounded-full border border-white/25 px-5 py-2.5 text-[13px] font-semibold transition-colors hover:border-gold hover:text-gold aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-ink"
              >
                {pressure ? "Ver a pintura" : "Ver a pressão do ar"}
              </button>
              <div className={`transition-opacity duration-500 ${pressure ? "opacity-100" : "opacity-0"}`}>
                <span className="block h-1 w-36 rounded-full bg-linear-to-r from-[#1f59ff] to-[#ff3a1f]" />
                <span className="mt-1.5 flex justify-between text-[10px] text-white/55">
                  <span>Ar puxa</span>
                  <span>Ar empurra</span>
                </span>
              </div>
            </div>

            <div className="flex gap-1" role="tablist" aria-label="Escolha o carro">
              {cars.map((option, index) => (
                <button
                  key={option.id}
                  type="button"
                  role="tab"
                  aria-selected={index === active}
                  onClick={() => setActive(index)}
                  className="relative px-1.5 py-2 text-[11px] whitespace-nowrap md:text-[12px] text-white/45 transition-colors hover:text-white aria-selected:text-white md:px-3"
                >
                  {option.wallName}
                  <span
                    className={`absolute inset-x-1.5 -bottom-0.5 h-px bg-gold transition-transform duration-300 md:inset-x-3 ${
                      index === active ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
