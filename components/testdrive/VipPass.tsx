"use client";

import { useMemo, useState, type FormEvent } from "react";
import type { Car } from "@/lib/cars";
import { TIMES, nextDays, passCode, whatsappLink, type Booking } from "@/lib/testDrive";

type VipPassProps = {
  car: Car;
  carIndex: number;
  colorIndex: number;
  onColorChange: (index: number) => void;
};

// Cartão do test drive. Frente: formulário (cor, nome, dia, horário).
// Ao enviar, o cartão vira (efeito 3D de CSS) e mostra o passe VIP pronto,
// com o botão do WhatsApp. Nada é enviado: é só uma demonstração.
export default function VipPass({ car, carIndex, colorIndex, onColorChange }: VipPassProps) {
  const days = useMemo(() => nextDays(), []);
  const [name, setName] = useState("");
  const [dayIndex, setDayIndex] = useState(2);
  const [time, setTime] = useState(TIMES[1]);
  const [error, setError] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(null);
  const color = car.colors[colorIndex];
  // Se a pessoa troca de carro ou de cor depois de gerar o passe, ele volta para a frente.
  const pass = booking && booking.car.id === car.id && booking.color === color.name ? booking : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (name.trim().length < 2) {
      setError(true);
      return;
    }
    setBooking({ car, color: color.name, name, day: days[dayIndex], time });
  }

  return (
    <div className="perspective-[1600px]">
      <div
        className={`grid transition-transform duration-1000 ease-[cubic-bezier(0.7,0,0.2,1)] transform-3d ${
          pass ? "rotate-y-180" : ""
        }`}
      >
        {/* ---------- Frente: formulário ---------- */}
        <form
          onSubmit={submit}
          className="flex flex-col rounded-2xl bg-[#f4f2ec] text-ink shadow-2xl backface-hidden [grid-area:1/1]"
          aria-hidden={pass !== null}
          inert={pass !== null}
        >
          <div className="flex items-baseline justify-between px-5 pt-5 text-[11px] font-semibold">
            <span>TCAR Imports</span>
            <span className="text-ink/50">{car.brand}</span>
            <span>Vaga {carIndex + 1}</span>
          </div>
          <p className="font-wide px-5 pt-1 text-[2.6rem] leading-none font-extrabold tracking-tighter">{car.wallName}</p>

          <div className="mt-4 border-t border-dashed border-ink/20 px-5 pt-4">
            <p className="flex justify-between text-[11px] font-semibold">
              <span className="text-ink/50">Pintura</span>
              <span>{color.name}</span>
            </p>
            <div className="mt-2 flex gap-2">
              {car.colors.map((option, index) => (
                <button
                  key={option.hex}
                  type="button"
                  onClick={() => onColorChange(index)}
                  aria-label={option.name}
                  aria-pressed={index === colorIndex}
                  className="h-7 flex-1 rounded-md border border-ink/15 transition-transform aria-pressed:scale-105 aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-ink"
                  style={{ background: option.hex }}
                />
              ))}
            </div>

            <label className="mt-4 block text-[11px] font-semibold text-ink/50" htmlFor="vip-name">
              Motorista
            </label>
            <input
              id="vip-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError(false);
              }}
              placeholder="Seu nome"
              autoComplete="name"
              className="mt-1 w-full border-b border-ink/30 bg-transparent py-1.5 text-lg font-semibold outline-none placeholder:text-ink/30 focus:border-ink"
            />
            {error && <p className="mt-1 text-[11px] font-semibold text-[#c8102e]">Escreva seu nome para gerar o passe.</p>}

            <p className="mt-4 flex justify-between text-[11px] font-semibold">
              <span className="text-ink/50">Dia</span>
              <span>{days[dayIndex].long}</span>
            </p>
            <div className="mt-2 grid grid-cols-7 gap-1">
              {days.map((day, index) => (
                <button
                  key={day.day}
                  type="button"
                  onClick={() => setDayIndex(index)}
                  aria-pressed={index === dayIndex}
                  className="rounded-md bg-ink/5 py-1.5 text-center leading-tight transition-colors aria-pressed:bg-ink aria-pressed:text-white"
                >
                  <span className="block text-[9px] uppercase opacity-60">{day.weekday}</span>
                  <span className="block text-[13px] font-bold">{day.day}</span>
                </button>
              ))}
            </div>

            <p className="mt-4 text-[11px] font-semibold text-ink/50">Horário</p>
            <div className="mt-2 grid grid-cols-3 gap-1">
              {TIMES.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setTime(option)}
                  aria-pressed={option === time}
                  className="rounded-md bg-ink/5 py-1.5 text-[13px] font-bold transition-colors aria-pressed:bg-ink aria-pressed:text-white"
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-auto px-5 pt-5 pb-5">
            <button
              type="submit"
              className="w-full rounded-lg bg-ink py-3 text-[14px] font-semibold text-white transition-colors hover:bg-[#1d1f24]"
            >
              Gerar meu passe VIP
            </button>
            <p className="mt-2 text-center text-[10px] text-ink/45">Demonstração de design: nada é enviado.</p>
          </div>
        </form>

        {/* ---------- Verso: o passe pronto ---------- */}
        <div
          className="flex rotate-y-180 flex-col overflow-hidden rounded-2xl bg-ink text-white shadow-2xl ring-1 ring-gold/40 backface-hidden [grid-area:1/1]"
          aria-hidden={pass === null}
          inert={pass === null}
        >
          {pass && <PassBack booking={pass} onEdit={() => setBooking(null)} />}
        </div>
      </div>
    </div>
  );
}

// Quadradinhos do "QR code" decorativo (9 x 9), tirados do código do passe:
// os três cantos sempre cheios, o resto "sorteado" a partir das letras do código.
function patternCells(code: string) {
  let seed = 0;
  for (const char of code) seed = (seed * 33 + char.charCodeAt(0)) >>> 0;
  return Array.from({ length: 81 }, (_, index) => {
    seed = (seed * 1103515245 + 12345) >>> 0;
    const corner = (index % 9 < 3 && index < 27) || (index % 9 > 5 && index < 27) || (index % 9 < 3 && index > 53);
    return corner || seed % 3 === 0;
  });
}

// "QR code" decorativo (não é lido por câmera).
function PassPattern({ code }: { code: string }) {
  const cells = patternCells(code);

  return (
    <div className="grid size-20 shrink-0 grid-cols-9 gap-px rounded bg-white p-1.5" aria-hidden="true">
      {cells.map((filled, index) => (
        <span key={index} className={filled ? "bg-ink" : ""} />
      ))}
    </div>
  );
}

function PassBack({ booking, onEdit }: { booking: Booking; onEdit: () => void }) {
  const code = passCode(booking);
  const rows = [
    ["Motorista", booking.name.trim()],
    ["Dia", booking.day.long],
    ["Horário", booking.time],
    ["Local", "TCAR Imports · Tatuapé, São Paulo"],
  ];

  return (
    <>
      <div
        className="px-5 pt-5 pb-4"
        style={{ background: `linear-gradient(135deg, ${booking.car.wallColor}, transparent 75%)` }}
      >
        <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold">Passe VIP · Test drive</p>
        <p className="font-wide mt-3 text-[2.2rem] leading-none font-extrabold tracking-tighter">{booking.car.wallName}</p>
        <p className="mt-1 text-[12px] text-white/70">
          {booking.car.brand} · {booking.color}
        </p>
      </div>

      <dl className="grid gap-3 border-t border-dashed border-white/15 px-5 py-4 text-[13px]">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-white/45">{label}</dt>
            <dd className="text-right font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex items-center gap-4 border-t border-dashed border-white/15 px-5 py-4">
        <PassPattern code={code} />
        <div>
          <p className="font-mono text-lg font-bold tracking-wider">{code}</p>
          <p className="mt-1 text-[11px] leading-snug text-white/50">
            Demonstração: nada foi enviado. Para combinar de verdade, chame no WhatsApp.
          </p>
        </div>
      </div>

      <div className="mt-auto flex flex-col gap-2 px-5 pb-5">
        <a
          href={whatsappLink(booking)}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg bg-gold py-3 text-center text-[14px] font-semibold text-ink transition-colors hover:bg-gold-soft"
        >
          Confirmar no WhatsApp
        </a>
        <button type="button" onClick={onEdit} className="py-2 text-[12px] text-white/55 hover:text-white">
          ← Editar o passe
        </button>
      </div>
    </>
  );
}
