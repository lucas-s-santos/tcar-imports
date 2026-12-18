"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import type { Car } from "@/lib/cars";
import PowerCounter from "./PowerCounter";
import RevealText from "@/components/RevealText";

type CarPanelProps = {
  car: Car;
  visible: boolean; // a câmera está parada na vaga deste carro
};

const formatSeconds = (value: number) => value.toLocaleString("pt-BR", { minimumFractionDigits: 1 });

// Painel com as informações do carro da vaga: potência, nome, frase e números.
export default function CarPanel({ car, visible }: CarPanelProps) {
  const contentRef = useRef<HTMLDivElement>(null);

  // Quando o carro muda, os textos entram de baixo, um depois do outro.
  useEffect(() => {
    gsap.fromTo(
      contentRef.current!.querySelectorAll("[data-line]"),
      { y: 24, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.8, stagger: 0.06, ease: "power3.out" },
    );
  }, [car.id]);

  const stats = [
    { value: `${formatSeconds(car.zeroToHundred)} s`, label: "0 a 100 km/h" },
    { value: `${car.topSpeed} km/h`, label: "Velocidade máxima" },
    { value: car.engine, label: "Motor" },
  ];

  return (
    <div
      className={`transition-opacity duration-500 ${visible ? "opacity-100" : "pointer-events-none opacity-0"}`}
    >
      <div ref={contentRef} className="max-w-md">
        <div data-line>
          <PowerCounter value={car.powerCv} />
        </div>
        <p data-line className="mt-5 text-[11px] uppercase tracking-[0.35em] text-gold">
          {car.brand}
        </p>
        <h3
          data-line
          className="font-wide mt-1 text-[clamp(2.2rem,4.4vw,4.2rem)] leading-[0.95] font-extrabold tracking-[-0.035em]"
        >
          <RevealText key={car.id} text={car.name} />
        </h3>
        <p data-line className="mt-4 text-[15px] leading-relaxed text-white/65">
          {car.description}
        </p>

        <dl data-line className="mt-6 grid grid-cols-3 gap-4 border-t border-white/10 pt-4">
          {stats.map((stat) => (
            <div key={stat.label}>
              <dt className="text-[10px] uppercase tracking-[0.2em] text-white/40">{stat.label}</dt>
              <dd className="mt-1 text-[15px] leading-snug font-semibold">{stat.value}</dd>
            </div>
          ))}
        </dl>

        <div data-line className="mt-7 flex items-center gap-5">
          <a
            href="#test-drive"
            className="pointer-events-auto group flex items-center gap-3 rounded-full bg-gold px-6 py-3.5 text-[14px] font-semibold text-ink transition-colors hover:bg-gold-soft"
          >
            Agendar test drive
            <span className="transition-transform group-hover:translate-x-1">→</span>
          </a>
          <p className="text-[12px] leading-snug text-white/45">
            Arraste o carro
            <br />
            para girar
          </p>
        </div>
      </div>
    </div>
  );
}
