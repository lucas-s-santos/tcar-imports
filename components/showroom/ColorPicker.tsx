"use client";

import { useState } from "react";

// Escolha de cor livre: três controles deslizantes (matiz, saturação e brilho) e o código #hex.
// É o mesmo jeito de escolher cor do Photoshop (HSV), só que em barras.

type Hsv = { h: number; s: number; v: number }; // h: 0–360, s e v: 0–1

// HSV → "#rrggbb" (fórmula padrão de conversão).
function hsvToHex({ h, s, v }: Hsv) {
  const channel = (n: number) => {
    const k = (n + h / 60) % 6;
    const value = v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${channel(5)}${channel(3)}${channel(1)}`;
}

// "#rrggbb" → HSV.
function hexToHsv(hex: string): Hsv {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  let h = 0;
  if (delta > 0) {
    if (max === r) h = 60 * (((g - b) / delta + 6) % 6);
    else if (max === g) h = 60 * ((b - r) / delta + 2);
    else h = 60 * ((r - g) / delta + 4);
  }
  return { h, s: max === 0 ? 0 : delta / max, v: max };
}

const HUE_TRACK =
  "linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)";

type SliderProps = {
  label: string;
  value: number;
  max: number;
  track: string; // fundo da barra (degradê)
  onChange: (value: number) => void;
};

function Slider({ label, value, max, track, onChange }: SliderProps) {
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      <input
        type="range"
        min={0}
        max={max}
        step={max / 200}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="color-range"
        style={{ background: track }}
      />
    </label>
  );
}

type ColorPickerProps = {
  value: string; // cor atual (#rrggbb)
  onChange: (hex: string) => void;
};

export default function ColorPicker({ value, onChange }: ColorPickerProps) {
  // A posição das barras fica guardada aqui. Se a cor mudar por fora (clicou numa cor pronta),
  // as barras pulam para ela. Comparar durante o desenho é o jeito que o React recomenda
  // para "ajustar um estado quando uma prop muda".
  const [hsv, setHsv] = useState(() => hexToHsv(value));
  const [typed, setTyped] = useState(value);
  if (hsvToHex(hsv) !== value.toLowerCase()) {
    setHsv(hexToHsv(value));
    setTyped(value);
  }

  function update(changes: Partial<Hsv>) {
    const next = { ...hsv, ...changes };
    setHsv(next);
    setTyped(hsvToHex(next));
    onChange(hsvToHex(next));
  }

  return (
    <div className="space-y-3">
      <Slider label="Matiz" value={hsv.h} max={360} track={HUE_TRACK} onChange={(h) => update({ h })} />
      <Slider
        label="Saturação"
        value={hsv.s}
        max={1}
        track={`linear-gradient(to right, ${hsvToHex({ ...hsv, s: 0 })}, ${hsvToHex({ ...hsv, s: 1 })})`}
        onChange={(s) => update({ s })}
      />
      <Slider
        label="Brilho"
        value={hsv.v}
        max={1}
        track={`linear-gradient(to right, #000, ${hsvToHex({ ...hsv, v: 1 })})`}
        onChange={(v) => update({ v })}
      />

      <div className="flex items-center gap-3">
        <span className="size-7 shrink-0 rounded-full border border-white/20" style={{ background: value }} />
        <input
          type="text"
          value={typed}
          maxLength={7}
          spellCheck={false}
          aria-label="Código da cor"
          onChange={(event) => {
            const text = event.target.value;
            setTyped(text);
            // Só aplica quando o código estiver completo (#rrggbb).
            if (/^#[0-9a-f]{6}$/i.test(text)) onChange(text.toLowerCase());
          }}
          className="w-28 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-[13px] uppercase outline-none focus:border-gold"
        />
      </div>
    </div>
  );
}
