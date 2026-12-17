"use client";

import { cars } from "@/lib/cars";
import { scrollToSection } from "@/lib/scroll";

type ShowroomNavProps = {
  activeIndex: number;
};

// Barra de baixo do showroom: um item por vaga. Clicar leva a câmera até ela.
export default function ShowroomNav({ activeIndex }: ShowroomNavProps) {
  return (
    <nav aria-label="Carros do showroom" className="grid grid-cols-5 gap-2 md:gap-6">
      {cars.map((car, index) => {
        const active = index === activeIndex;
        return (
          <button
            key={car.id}
            type="button"
            onClick={() => scrollToSection(`vaga-${car.id}`, 1.8)}
            aria-current={active ? "true" : undefined}
            className="pointer-events-auto group text-left"
          >
            {/* Linha de cima: dourada no carro atual */}
            <span className="relative block h-px w-full bg-white/15">
              <span
                className={`absolute inset-y-0 left-0 bg-gold transition-all duration-700 ${active ? "w-full" : "w-0"}`}
              />
            </span>
            <span
              className={`mt-2 block truncate text-[11px] font-semibold transition-colors md:text-[13px] ${
                active ? "text-white" : "text-white/45 group-hover:text-white/80"
              }`}
            >
              {car.wallName}
            </span>
            <span className="hidden text-[11px] text-white/35 md:block">{car.brand}</span>
          </button>
        );
      })}
    </nav>
  );
}
