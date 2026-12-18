"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { cars } from "@/lib/cars";
import { useIsMobile } from "@/lib/useIsMobile";
import RevealText from "@/components/RevealText";

const TestDriveCanvas = dynamic(() => import("./TestDriveCanvas"), { ssr: false });
// O passe usa a data de hoje (próximos 7 dias): ele só pode ser montado no navegador,
// senão a data ficaria "congelada" no dia em que o site foi gerado.
const VipPass = dynamic(() => import("./VipPass"), {
  ssr: false,
  loading: () => <div className="h-[620px] rounded-2xl bg-white/10" />,
});

// Seção 8: test drive VIP.
// Fundo na cor de assinatura do carro (com ripas e uma faixa de luz na diagonal),
// o nome gigante atrás, o carro em 3D na frente e o passe VIP para preencher.
// Trocar de carro troca tudo junto: cor da parede, nome, carro e passe.
export default function TestDriveSection() {
  const isMobile = useIsMobile();
  const [carIndex, setCarIndex] = useState(2); // começa na SF90
  const [colorIndex, setColorIndex] = useState(0);
  const car = cars[carIndex];

  function chooseCar(index: number) {
    setCarIndex(index);
    setColorIndex(0);
  }

  return (
    <section
      id="test-drive"
      className="relative overflow-hidden bg-ink transition-colors duration-700 md:h-svh md:min-h-[720px]"
      style={{ backgroundColor: car.wallColor }}
      aria-label="Agende um test drive VIP"
    >
      {/* Parede: ripas verticais, faixa de luz na diagonal e o chão escurecendo */}
      <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(90deg,rgba(0,0,0,0.22)_0_2px,transparent_2px_16px)]" />
      <div className="pointer-events-none absolute -inset-x-1/4 top-[18%] h-[38%] -rotate-[14deg] bg-linear-to-b from-white/0 via-white/35 to-white/0 mix-blend-soft-light" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-linear-to-t from-ink via-ink/80 to-transparent md:h-[45%]" />

      <div className="relative mx-auto h-full max-w-[1400px] px-5 pt-24 pb-10 md:px-10 md:pt-28 md:pb-8">
        {/* Título */}
        <p className="text-[11px] uppercase tracking-[0.35em] text-white/80">Test drive VIP</p>
        <h2 className="font-wide mt-3 max-w-md text-[2.6rem] leading-[0.95] font-extrabold tracking-tight md:text-6xl">
          <RevealText text="Sua volta na TCAR" />
        </h2>

        {/* Palco: nome gigante atrás e o carro em 3D na frente.
            No celular é um bloco na página; no desktop ocupa a seção inteira, por trás de tudo. */}
        <div className="relative -mx-5 mt-2 h-[80vw] md:static md:m-0 md:h-auto">
          <p
            key={car.id}
            className="font-wide pointer-events-none absolute inset-x-0 top-[6%] animate-[rise_0.8s_cubic-bezier(0.2,0.8,0.2,1)] text-center text-[19vw] leading-none font-extrabold tracking-tighter text-ink/85 md:top-[33%] md:right-[400px] md:text-[12vw]"
            aria-hidden="true"
          >
            {car.wallName}
          </p>
          <TestDriveCanvas
            active={carIndex}
            colorIndex={colorIndex}
            isMobile={isMobile}
            className="absolute inset-0 md:pr-[400px]"
          />
        </div>

        {/* Escolha do carro */}
        <div className="relative md:absolute md:bottom-8 md:left-10 md:right-[420px]">
          <p className="mb-2 text-[11px] font-semibold text-white/60">Qual deles?</p>
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:px-0" role="tablist" aria-label="Escolha o carro">
            {cars.map((option, index) => (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={index === carIndex}
                onClick={() => chooseCar(index)}
                className="min-w-[120px] flex-1 rounded-lg border border-white/10 bg-black/45 px-3 py-2.5 text-left backdrop-blur transition-colors hover:border-white/40 aria-selected:border-white aria-selected:bg-white aria-selected:text-ink"
              >
                <span className="mb-2 block h-1 w-6 rounded-full" style={{ background: option.wallColor }} />
                <span className="font-wide block text-[13px] font-extrabold">{option.wallName}</span>
                <span className="block text-[11px] opacity-60">{option.brand}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Passe VIP */}
        <div className="relative mt-8 md:absolute md:top-24 md:right-10 md:mt-0 md:w-[360px]">
          <VipPass car={car} carIndex={carIndex} colorIndex={colorIndex} onColorChange={setColorIndex} />
        </div>
      </div>
    </section>
  );
}
