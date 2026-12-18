import type { Car } from "@/lib/cars";
import type { CarConfig } from "@/lib/configurator";
import ConceptBadge from "@/components/ConceptBadge";

type CinemaOverlayProps = {
  car: Car;
  config: CarConfig;
  isMobile: boolean;
  onExit: () => void;
};

// Por cima do 3D no modo cinema: faixas pretas (formato de cinema), o nome do carro,
// a cor atual e o crédito do modelo. Clicar em qualquer lugar sai do modo.
export default function CinemaOverlay({ car, config, isMobile, onExit }: CinemaOverlayProps) {
  const color = car.colors[config.color];

  return (
    <div className="absolute inset-0">
      {/* Faixas pretas de cima e de baixo, entrando devagar */}
      <div className="absolute inset-x-0 top-0 h-[7svh] origin-top animate-[bar_1s_cubic-bezier(0.2,0.8,0.2,1)] bg-black" />
      <div className="absolute inset-x-0 bottom-0 h-[7svh] origin-bottom animate-[bar_1s_cubic-bezier(0.2,0.8,0.2,1)] bg-black" />

      {/* A tela inteira é o botão de sair */}
      <button
        type="button"
        onClick={onExit}
        aria-label="Sair do modo cinema"
        data-cursor="Sair"
        className="pointer-events-auto absolute inset-0 cursor-pointer"
      />

      {/* No celular o aviso de sair fica embaixo do selo; no desktop, do outro lado */}
      <div className="pointer-events-none absolute inset-x-5 top-[calc(7svh+12px)] flex flex-col items-start gap-2 md:inset-x-10 md:flex-row md:justify-between">
        <ConceptBadge />
        <p className="pl-1 text-[10px] whitespace-nowrap uppercase tracking-[0.25em] text-white/50 md:pt-1.5 md:text-[11px]">
          {isMobile ? "Toque para sair" : "Clique ou Esc para sair"}
        </p>
      </div>

      <div className="pointer-events-none absolute inset-x-5 bottom-[calc(7svh+20px)] md:inset-x-10">
        <p className="text-[11px] uppercase tracking-[0.35em] text-gold">{car.brand}</p>
        <p className="font-wide mt-1 text-[clamp(2.4rem,6vw,5.5rem)] leading-[0.9] font-extrabold tracking-[-0.035em]">
          {car.name}
        </p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          {/* key: a cada cor nova, o nome entra de novo com a animação */}
          <p key={color.name} className="flex animate-[rise_0.7s_cubic-bezier(0.2,0.8,0.2,1)] items-center gap-2 text-[14px] text-white/80">
            <span className="size-3 rounded-full border border-white/30" style={{ backgroundColor: color.hex }} />
            {color.name}
          </p>
          {car.credit && (
            <p className="text-[10px] text-white/40">
              Modelo 3D: &quot;{car.credit.title}&quot; por {car.credit.author} (CC BY 4.0)
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
