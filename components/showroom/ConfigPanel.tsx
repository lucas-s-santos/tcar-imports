"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import type { Car } from "@/lib/cars";
import {
  CALIPER_OPTIONS,
  FINISH_OPTIONS,
  RIM_OPTIONS,
  WALL_OPTIONS,
  type CarConfig,
  type PartFinish,
} from "@/lib/configurator";

type ConfigPanelProps = {
  car: Car;
  config: CarConfig;
  onChange: (changes: Partial<CarConfig>) => void;
  onClose: () => void;
  onCinema: () => void; // liga o modo cinema
  onPrevious: () => void;
  onNext: () => void;
};

const formatSeconds = (value: number) => value.toLocaleString("pt-BR", { minimumFractionDigits: 1 });

// Interruptor liga/desliga.
function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className="flex w-full items-center justify-between py-3 text-[14px]"
    >
      {label}
      <span className={`relative h-6 w-11 rounded-full transition-colors ${checked ? "bg-gold" : "bg-white/15"}`}>
        <span
          className={`absolute top-1 left-1 h-4 w-4 rounded-full bg-white transition-transform ${checked ? "translate-x-5" : ""}`}
        />
      </span>
    </button>
  );
}

// Título pequeno de cada grupo de opções.
function Label({ children }: { children: React.ReactNode }) {
  return <p className="text-[10px] uppercase tracking-[0.25em] text-white/40">{children}</p>;
}

// Botões em "pílula", um ao lado do outro (escolhe uma opção).
function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="mt-3 grid grid-cols-3 gap-1 rounded-full bg-white/5 p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
          className={`rounded-full py-2 text-[12px] transition-colors ${
            value === option.value ? "bg-white text-ink" : "text-white/60 hover:text-white"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

// Bolinhas de cor dos aros e das pinças. A primeira ("Original") mostra meio a meio
// porque mantém as cores que o modelo 3D já tem.
function PartSwatches({
  options,
  value,
  onChange,
}: {
  options: PartFinish[];
  value: number;
  onChange: (index: number) => void;
}) {
  return (
    <div className="mt-3 flex flex-wrap gap-2.5">
      {options.map((option, index) => (
        <button
          key={option.name}
          type="button"
          onClick={() => onChange(index)}
          aria-label={option.name}
          aria-pressed={value === index}
          title={option.name}
          className={`h-8 w-8 rounded-full border-2 transition-transform hover:scale-110 ${
            value === index ? "border-gold" : "border-white/15"
          }`}
          style={{
            background: option.hex
              ? // brilho no canto, para parecer metal
                `radial-gradient(circle at 30% 30%, rgba(255,255,255,${option.metalness * 0.45}), transparent 60%), ${option.hex}`
              : "linear-gradient(135deg, #8b8e94 50%, #1b1c1f 50%)",
          }}
        />
      ))}
    </div>
  );
}

// Painel do configurador: cor, acabamento, aros, pinças, parede de luz, faixas, faróis, ficha técnica e
// anterior/próximo. No desktop fica à direita; no celular, embaixo (com rolagem própria).
export default function ConfigPanel({ car, config, onChange, onClose, onCinema, onPrevious, onNext }: ConfigPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const color = car.colors[config.color];

  // Entra deslizando quando abre e quando troca de carro.
  useEffect(() => {
    gsap.fromTo(
      panelRef.current!.querySelectorAll("[data-line]"),
      { x: 30, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.7, stagger: 0.04, ease: "power3.out" },
    );
  }, [car.id]);

  const specs = [
    { label: "Potência", value: `${car.powerCv.toLocaleString("pt-BR")} cv` },
    { label: "0 a 100 km/h", value: `${formatSeconds(car.zeroToHundred)} s` },
    { label: "Velocidade máxima", value: `${car.topSpeed} km/h` },
    { label: "Motor", value: car.engine },
  ];

  return (
    <div
      ref={panelRef}
      // data-lenis-prevent: a rolagem dentro do painel é do painel, não da página.
      data-lenis-prevent
      className="pointer-events-auto h-full overflow-y-auto overscroll-contain rounded-t-3xl border border-white/10 bg-ink/85 px-5 pt-5 pb-8 backdrop-blur-xl md:rounded-3xl md:px-7 md:pt-7"
    >
      <div data-line className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-2 text-[13px] text-white/60 transition-colors hover:text-white"
        >
          <span aria-hidden>←</span> Voltar ao corredor
        </button>
        <button
          type="button"
          onClick={onCinema}
          className="flex items-center gap-2 rounded-full border border-gold/50 px-3.5 py-1.5 text-[12px] text-gold transition-colors hover:bg-gold hover:text-ink"
        >
          <span aria-hidden className="text-[9px]">▶</span> Modo cinema
        </button>
      </div>

      <p data-line className="mt-5 text-[11px] uppercase tracking-[0.35em] text-gold">
        {car.brand}
      </p>
      <h3 data-line className="font-wide mt-1 text-3xl leading-[0.95] font-extrabold tracking-[-0.03em]">
        {car.name}
      </h3>

      {/* Pintura */}
      <div data-line className="mt-6">
        <Label>Pintura · {color.name}</Label>
        <div className="mt-3 flex gap-3">
          {car.colors.map((option, index) => (
            <button
              key={option.hex}
              type="button"
              onClick={() => onChange({ color: index })}
              aria-label={option.name}
              aria-pressed={config.color === index}
              className={`h-10 w-10 rounded-full border-2 transition-transform hover:scale-110 ${
                config.color === index ? "border-gold" : "border-white/15"
              }`}
              style={{ backgroundColor: option.hex }}
            />
          ))}
        </div>
      </div>

      {/* Acabamento da pintura */}
      <div data-line className="mt-6">
        <Label>Acabamento</Label>
        <Segmented options={FINISH_OPTIONS} value={config.finish} onChange={(finish) => onChange({ finish })} />
      </div>

      {/* Aros e pinças de freio */}
      <div data-line className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-1">
        <div>
          <Label>Aros · {RIM_OPTIONS[config.rim].name}</Label>
          <PartSwatches options={RIM_OPTIONS} value={config.rim} onChange={(rim) => onChange({ rim })} />
        </div>
        <div>
          <Label>Pinças de freio · {CALIPER_OPTIONS[config.caliper].name}</Label>
          <PartSwatches
            options={CALIPER_OPTIONS}
            value={config.caliper}
            onChange={(caliper) => onChange({ caliper })}
          />
        </div>
      </div>

      {/* Parede de luz */}
      <div data-line className="mt-6">
        <Label>Parede de luz</Label>
        <Segmented options={WALL_OPTIONS} value={config.wall} onChange={(wall) => onChange({ wall })} />
      </div>

      <div data-line className="mt-4 divide-y divide-white/10 border-y border-white/10">
        <Toggle label="Faixas de corrida" checked={config.stripes} onChange={() => onChange({ stripes: !config.stripes })} />
        <Toggle label="Faróis" checked={config.headlights} onChange={() => onChange({ headlights: !config.headlights })} />
      </div>

      {/* Ficha técnica */}
      <dl data-line className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3">
        {specs.map((spec) => (
          <div key={spec.label}>
            <dt className="text-[10px] uppercase tracking-[0.2em] text-white/40">{spec.label}</dt>
            <dd className="mt-0.5 text-[14px] leading-snug font-semibold">{spec.value}</dd>
          </div>
        ))}
      </dl>

      <div data-line className="mt-7 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onPrevious}
          className="rounded-full border border-white/15 py-3 text-[13px] transition-colors hover:border-white/40"
        >
          ← Anterior
        </button>
        <button
          type="button"
          onClick={onNext}
          className="rounded-full bg-gold py-3 text-[13px] font-semibold text-ink transition-colors hover:bg-gold-soft"
        >
          Próximo →
        </button>
      </div>
    </div>
  );
}
