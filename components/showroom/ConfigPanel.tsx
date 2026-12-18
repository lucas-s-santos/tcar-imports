"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import type { Car } from "@/lib/cars";
import {
  CALIPER_OPTIONS,
  FINISH_OPTIONS,
  RIM_OPTIONS,
  STRIPE_OPTIONS,
  TINT_OPTIONS,
  WALL_OPTIONS,
  paintHex,
  paintName,
  type CarConfig,
} from "@/lib/configurator";
import ColorPicker from "./ColorPicker";

type ConfigPanelProps = {
  car: Car;
  config: CarConfig;
  onChange: (changes: Partial<CarConfig>) => void;
  onCinema: () => void; // liga o modo cinema
};

// As abas do configurador, como no site das montadoras.
const TABS = ["Pintura", "Rodas", "Vidros", "Estilo"] as const;
type Tab = (typeof TABS)[number];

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
function Segmented<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div
      className="mt-3 grid gap-1 rounded-full bg-white/5 p-1"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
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

// Bolinhas de cor (aros, pinças, faixas). Uma opção sem cor ("Original", "Automática")
// aparece meio a meio.
function Swatches({
  options,
  value,
  onChange,
}: {
  options: { name: string; hex: string | null; metalness?: number }[];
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
                `radial-gradient(circle at 30% 30%, rgba(255,255,255,${(option.metalness ?? 0.3) * 0.45}), transparent 60%), ${option.hex}`
              : "linear-gradient(135deg, #8b8e94 50%, #1b1c1f 50%)",
          }}
        />
      ))}
    </div>
  );
}

// Configurador dentro da vaga do showroom, em abas: pintura (cores oficiais ou qualquer cor),
// rodas, vidros e estilo. No desktop fica à direita; no celular, embaixo.
export default function ConfigPanel({ car, config, onChange, onCinema }: ConfigPanelProps) {
  const [tab, setTab] = useState<Tab>("Pintura");
  const contentRef = useRef<HTMLDivElement>(null);
  const hex = paintHex(car, config);

  // O conteúdo da aba entra deslizando (quando troca de aba ou de carro).
  useEffect(() => {
    gsap.fromTo(
      contentRef.current!.children,
      { y: 14, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.5, stagger: 0.05, ease: "power3.out" },
    );
  }, [tab, car.id]);

  return (
    <div
      // data-lenis-prevent: a rolagem dentro do painel é do painel, não da página.
      data-lenis-prevent
      className="pointer-events-auto flex h-full flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-ink/80 backdrop-blur-xl md:rounded-3xl"
    >
      {/* Topo: título + modo cinema */}
      <div className="flex items-center justify-between gap-3 px-5 pt-4 md:px-6 md:pt-5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.3em] text-gold">Monte o seu</p>
          {/* No celular o painel da esquerda não aparece: o nome do carro fica aqui */}
          <p className="font-wide text-lg leading-tight font-extrabold md:hidden">{car.name}</p>
        </div>
        <button
          type="button"
          onClick={onCinema}
          className="flex shrink-0 items-center gap-2 rounded-full border border-gold/50 px-3.5 py-1.5 text-[12px] text-gold transition-colors hover:bg-gold hover:text-ink"
        >
          <span aria-hidden className="text-[9px]">
            ▶
          </span>{" "}
          Modo cinema
        </button>
      </div>

      {/* Abas */}
      <div role="tablist" className="mx-5 mt-4 flex gap-5 border-b border-white/10 md:mx-6">
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={tab === name}
            onClick={() => setTab(name)}
            className={`relative pb-2.5 text-[13px] transition-colors ${
              tab === name ? "text-white" : "text-white/45 hover:text-white/80"
            }`}
          >
            {name}
            <span
              className={`absolute inset-x-0 -bottom-px h-0.5 bg-gold transition-transform duration-300 ${
                tab === name ? "scale-x-100" : "scale-x-0"
              }`}
            />
          </button>
        ))}
      </div>

      {/* Conteúdo da aba (rola por dentro se não couber) */}
      <div
        ref={contentRef}
        role="tabpanel"
        className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 pt-5 pb-6 md:px-6"
      >
        {tab === "Pintura" && (
          <>
            <div>
              <Label>Cores oficiais · {paintName(car, config)}</Label>
              <div className="mt-3 flex gap-3">
                {car.colors.map((option) => (
                  <button
                    key={option.hex}
                    type="button"
                    onClick={() => onChange({ paint: option.hex })}
                    aria-label={option.name}
                    aria-pressed={hex === option.hex}
                    title={option.name}
                    className={`h-10 w-10 rounded-full border-2 transition-transform hover:scale-110 ${
                      hex === option.hex ? "border-gold" : "border-white/15"
                    }`}
                    style={{ backgroundColor: option.hex }}
                  />
                ))}
              </div>
            </div>
            <div>
              <Label>Qualquer cor</Label>
              <div className="mt-3">
                <ColorPicker value={hex} onChange={(paint) => onChange({ paint })} />
              </div>
            </div>
            <div>
              <Label>Acabamento</Label>
              <Segmented options={FINISH_OPTIONS} value={config.finish} onChange={(finish) => onChange({ finish })} />
            </div>
          </>
        )}

        {tab === "Rodas" && (
          <>
            <div>
              <Label>Aros · {RIM_OPTIONS[config.rim].name}</Label>
              <Swatches options={RIM_OPTIONS} value={config.rim} onChange={(rim) => onChange({ rim })} />
            </div>
            <div>
              <Label>Pinças de freio · {CALIPER_OPTIONS[config.caliper].name}</Label>
              <Swatches
                options={CALIPER_OPTIONS}
                value={config.caliper}
                onChange={(caliper) => onChange({ caliper })}
              />
            </div>
          </>
        )}

        {tab === "Vidros" && (
          <>
            <div>
              <Label>Película</Label>
              <Segmented
                options={TINT_OPTIONS.map((option, index) => ({ value: index, label: option.label }))}
                value={config.tint}
                onChange={(tint) => onChange({ tint })}
              />
            </div>
            <div className="border-y border-white/10">
              <Toggle
                label="Faróis acesos"
                checked={config.headlights}
                onChange={() => onChange({ headlights: !config.headlights })}
              />
            </div>
          </>
        )}

        {tab === "Estilo" && (
          <>
            <div className="border-y border-white/10">
              <Toggle
                label="Faixas de corrida"
                checked={config.stripes}
                onChange={() => onChange({ stripes: !config.stripes })}
              />
            </div>
            <div className={config.stripes ? "" : "pointer-events-none opacity-40"}>
              <Label>Cor das faixas · {STRIPE_OPTIONS[config.stripeColor].name}</Label>
              <Swatches
                options={STRIPE_OPTIONS}
                value={config.stripeColor}
                onChange={(stripeColor) => onChange({ stripeColor })}
              />
            </div>
            <div>
              <Label>Parede de luz</Label>
              <Segmented options={WALL_OPTIONS} value={config.wall} onChange={(wall) => onChange({ wall })} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
