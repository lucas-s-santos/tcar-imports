"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { scrollToSection } from "@/lib/scroll";

// Índice lateral: os números das seções em pé, do lado direito, sempre na tela.
// - o número da seção atual fica dourado;
// - passando o mouse num número, o nome da seção aparece do lado;
// - a linha dourada mostra quanto da página já foi rolado.
// No celular ficam só os pontinhos e a linha, para não tampar o carro.
const SECTIONS = [
  { id: "topo", label: "Início" },
  { id: "showroom", label: "Showroom" },
  { id: "corrida", label: "0 a 100" },
  { id: "numeros", label: "Velocidade" },
  { id: "colecao", label: "A coleção" },
  { id: "test-drive", label: "Test drive" },
  { id: "fim", label: "Assinatura" },
];

type SideIndexProps = {
  visible: boolean; // aparece depois do loader
};

export default function SideIndex({ visible }: SideIndexProps) {
  const [active, setActive] = useState(0);
  const line = useRef<HTMLSpanElement>(null);

  // A cada frame: qual seção passou do meio da tela e quanto da página foi rolado.
  useEffect(() => {
    let last = -1;
    const update = () => {
      const middle = window.innerHeight / 2;
      let current = 0;
      SECTIONS.forEach((section, index) => {
        const element = document.getElementById(section.id);
        if (element && element.getBoundingClientRect().top <= middle) current = index;
      });
      if (current !== last) {
        last = current;
        setActive(current);
      }
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      line.current!.style.transform = `scaleY(${scrollable > 0 ? window.scrollY / scrollable : 0})`;
    };
    gsap.ticker.add(update);
    return () => gsap.ticker.remove(update);
  }, []);

  return (
    <nav
      aria-label="Seções da página"
      className={`side-index fixed top-[40%] right-2 z-40 -translate-y-1/2 md:top-1/2 transition-opacity duration-700 md:right-6 ${
        visible ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      <div className="relative flex flex-col items-end gap-3 md:gap-4">
        {/* trilho e linha de progresso, atrás dos números */}
        <span className="absolute top-0 right-[3px] bottom-0 w-px bg-white/12 md:right-[-10px]" aria-hidden="true">
          <span ref={line} className="absolute inset-0 origin-top scale-y-0 bg-gold" />
        </span>

        {SECTIONS.map((section, index) => {
          const current = index === active;
          return (
            <button
              key={section.id}
              type="button"
              onClick={() => scrollToSection(section.id, 1.6)}
              aria-current={current ? "true" : undefined}
              aria-label={`${String(index + 1).padStart(2, "0")} ${section.label}`}
              className="group relative flex items-center justify-end gap-3 py-0.5"
            >
              {/* nome: aparece no hover (só desktop) */}
              <span
                className={`pointer-events-none absolute right-full mr-3 hidden rounded-full bg-ink/80 px-3 py-1 text-[11px] font-semibold tracking-[0.2em] whitespace-nowrap uppercase opacity-0 backdrop-blur transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:opacity-100 md:block translate-x-2 ${
                  current ? "text-gold" : "text-white"
                }`}
              >
                {section.label}
              </span>
              {/* número em pé (desktop) */}
              <span
                className={`font-wide hidden text-[11px] font-extrabold tabular-nums transition-colors duration-300 [writing-mode:vertical-rl] md:block ${
                  current ? "text-gold" : "text-white/35 group-hover:text-white"
                }`}
                aria-hidden="true"
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              {/* pontinho (celular) */}
              <span
                className={`block size-[7px] rounded-full transition-colors md:hidden ${current ? "bg-gold" : "bg-white/30"}`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </nav>
  );
}
