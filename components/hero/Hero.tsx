"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import ConceptBadge from "@/components/ConceptBadge";
import RevealText from "@/components/RevealText";
import { cars } from "@/lib/cars";

type HeroProps = {
  started: boolean; // a cortina do loader começou a abrir
  isMobile: boolean;
  onEnter: () => void;
};

// Textos do hero. O cenário 3D fica atrás (Experience); por isso a seção deixa
// os cliques passarem (pointer-events-none), menos no botão e nos links.
export default function Hero({ started, isMobile, onEnter }: HeroProps) {
  const contentRef = useRef<HTMLDivElement>(null);

  // Textos sobem depois que o loader some.
  useEffect(() => {
    if (!started) return;
    gsap.fromTo(
      contentRef.current!.querySelectorAll("[data-reveal]"),
      { y: 40, opacity: 0 },
      { y: 0, opacity: 1, duration: 1.1, stagger: 0.08, ease: "power3.out", delay: 0.9 },
    );
  }, [started]);

  // Ao rolar, o texto some aos poucos e sobe um pouco mais rápido que a página,
  // para a tela ficar livre quando a câmera entra no túnel.
  useEffect(() => {
    const content = contentRef.current!;
    function update() {
      const progress = Math.min(window.scrollY / window.innerHeight, 1);
      content.style.opacity = String(1 - Math.min(progress / 0.3, 1));
      content.style.transform = `translateY(${-progress * 120}px)`;
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <section
      id="topo"
      data-stage-block
      className="pointer-events-none relative z-10 h-svh min-h-[600px] w-full overflow-hidden"
    >
      <div
        ref={contentRef}
        className="absolute inset-0 flex flex-col justify-between px-5 pt-20 pb-7 md:px-10 md:pt-28 md:pb-10"
      >
        <div data-reveal className="opacity-0 md:self-end">
          <ConceptBadge />
        </div>

        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl">
            <p
              data-reveal
              className="mb-4 text-[11px] uppercase tracking-[0.35em] text-gold opacity-0"
            >
              TCAR Imports · Tatuapé, SP
            </p>
            {/* o título cai letra por letra quando a cortina do loader abre */}
            <h1 className="font-wide text-[clamp(2.4rem,5.8vw,6rem)] leading-[0.9] font-extrabold tracking-[-0.035em]">
              <RevealText text="Supercarros," play={started} delay={900} />
              <br />
              <RevealText text="lado a lado" play={started} delay={1300} />
              <span data-reveal className="inline-block text-gold opacity-0">
                .
              </span>
            </h1>
            <p data-reveal className="mt-5 max-w-md text-[15px] leading-relaxed text-white/65 opacity-0">
              Entre no showroom, dê a volta em cada carro e escolha a cor.
            </p>
            <p
              data-reveal
              className="mt-5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] uppercase tracking-[0.2em] text-white/40 opacity-0"
            >
              <span className="text-white/70">{String(cars.length).padStart(2, "0")} em exposição</span>
              {cars.map((car) => (
                // No celular os nomes já aparecem nos créditos logo abaixo
                <span key={car.id} className="hidden md:inline">
                  {car.name}
                </span>
              ))}
            </p>
          </div>

          <div data-reveal className="flex flex-col gap-3 opacity-0 md:items-end">
            <button
              type="button"
              onClick={onEnter}
              className="pointer-events-auto group flex items-center justify-center gap-3 rounded-full bg-gold px-7 py-4 text-[15px] font-semibold text-ink transition-colors hover:bg-gold-soft"
            >
              Entrar no showroom
              <span className="transition-transform group-hover:translate-x-1">→</span>
            </button>
            <p className="text-center text-[12px] text-white/45 md:text-right">
              {isMobile
                ? "Toque no botão ou arraste para olhar em volta"
                : "Clique no arco dourado ou arraste para olhar em volta"}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
