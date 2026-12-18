"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { cars } from "@/lib/cars";
import { SIDE_MARGIN_PERCENT } from "@/lib/collection";
import { requestConfigurator } from "@/lib/configurator";
import { formatSeconds } from "@/lib/race";
import { useIsMobile } from "@/lib/useIsMobile";
import RevealText from "@/components/RevealText";

const CollectionCanvas = dynamic(() => import("./CollectionCanvas"), { ssr: false });

// Seção 7: a coleção vista de cima.
// Passar o mouse num carro acende a vaga dele e escreve o nome grande embaixo;
// clicar leva até a vaga do showroom com o configurador aberto.
// Os botões ficam por cima do 3D, um por vaga (colunas no desktop, linhas no celular).
export default function CollectionSection() {
  const isMobile = useIsMobile();
  const [hovered, setHovered] = useState<number | null>(null);
  const chosen = hovered === null ? null : cars[hovered];

  return (
    <section id="colecao" className="relative bg-[#08090b]" aria-label="A coleção vista de cima">
      {isMobile ? (
        <MobileCollection />
      ) : (
        <div className="relative h-svh min-h-[680px] overflow-hidden">
          <CollectionCanvas isMobile={false} hovered={hovered} />

          {/* uma coluna clicável por vaga, com o nome embaixo do carro */}
          <ul
            className="absolute inset-x-0 top-0 grid h-[60%] grid-cols-5"
            style={{ paddingInline: SIDE_MARGIN_PERCENT }}
            onMouseLeave={() => setHovered(null)}
          >
            {cars.map((car, index) => (
              <li key={car.id} className="h-full">
                <button
                  type="button"
                  onMouseEnter={() => setHovered(index)}
                  onFocus={() => setHovered(index)}
                  onBlur={() => setHovered(null)}
                  onClick={() => requestConfigurator(index)}
                  data-cursor="Configurar"
                  className="flex h-full w-full flex-col items-center justify-end pb-2 outline-none focus-visible:bg-white/5"
                  aria-label={`${car.brand} ${car.name}: abrir no configurador`}
                >
                  <span
                    className={`font-wide text-lg font-extrabold transition-colors duration-300 ${
                      hovered === index ? "text-white" : "text-white/30"
                    }`}
                  >
                    {car.wallName}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {/* nome grande do carro escolhido (ou o título da seção) */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto max-w-[1400px] px-10 pb-10">
            <p className="text-[11px] uppercase tracking-[0.35em] text-gold">
              {chosen ? chosen.brand : "Vista de cima"}
            </p>
            <h2
              key={chosen?.id ?? "titulo"}
              className="font-wide mt-2 animate-[rise_0.6s_cubic-bezier(0.2,0.8,0.2,1)] text-[9vw] leading-[0.9] font-extrabold tracking-tighter"
            >
              {chosen ? chosen.name : "A coleção"}
            </h2>
            <div className="mt-5 flex items-end justify-between gap-10 border-t border-white/10 pt-4 text-[13px]">
              <p className="max-w-lg text-white/55">
                {chosen
                  ? chosen.description
                  : "Os cinco carros do showroom estacionados lado a lado. Passe o mouse para acender a vaga e clique para configurar."}
              </p>
              {chosen && (
                <p className="flex shrink-0 gap-6 whitespace-nowrap">
                  <span>
                    <strong className="font-semibold">{chosen.powerCv.toLocaleString("pt-BR")}</strong> cv
                  </span>
                  <span>
                    <strong className="font-semibold">{formatSeconds(chosen.zeroToHundred)} s</strong> de 0 a 100
                  </span>
                  <span className="text-gold">Clique para configurar →</span>
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

// Celular: título em cima e os carros um embaixo do outro, com a ficha ao lado.
function MobileCollection() {
  return (
    <div className="px-5 pt-24 pb-14">
      <p className="text-[11px] uppercase tracking-[0.35em] text-gold">Vista de cima</p>
      <h2 className="font-wide mt-3 text-[2.6rem] leading-[0.95] font-extrabold tracking-tight">
        <RevealText text="A coleção" />
      </h2>
      <p className="mt-3 text-[13px] text-white/55">Toque num carro para abrir no configurador.</p>

      <div className="relative -mx-5 mt-8 h-[150vw] max-h-[680px]">
        <CollectionCanvas isMobile hovered={null} />
        <ul className="absolute inset-0 grid grid-rows-5">
          {cars.map((car, index) => (
            <li key={car.id}>
              <button
                type="button"
                onClick={() => requestConfigurator(index)}
                className="flex h-full w-full flex-col items-start justify-center pr-5 pl-[60%] text-left"
              >
                <span className="font-wide text-base leading-tight font-extrabold">{car.wallName}</span>
                <span className="mt-1 text-[11px] text-white/50">{car.brand}</span>
                <span className="mt-1.5 text-[11px] leading-snug text-white/70">
                  {car.powerCv.toLocaleString("pt-BR")} cv · {formatSeconds(car.zeroToHundred)} s de 0 a 100
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
