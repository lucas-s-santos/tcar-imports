import type { RefObject } from "react";
import { cars } from "@/lib/cars";
import { FALL_ORDER, GAUGE_MAX, gaugeAngle } from "@/lib/speedometer";

// O mostrador do velocímetro, em SVG (fica nítido em qualquer tamanho).
// Tudo é desenhado num quadrado de 1000 x 1000 com o centro em (500, 500).
// As partes que mexem com a rolagem (ponteiro, arco dourado e as marcas de cada carro)
// recebem uma ref: a seção atualiza elas direto, a cada frame, sem passar pelo React.

const CENTER = 500;

// Ponto no círculo de raio r, no ângulo do mostrador (0 grau = para cima).
function point(angle: number, radius: number) {
  const radians = (angle * Math.PI) / 180;
  return { x: CENTER + radius * Math.sin(radians), y: CENTER - radius * Math.cos(radians) };
}

// Arco do mostrador entre duas velocidades.
function arcPath(fromSpeed: number, toSpeed: number, radius: number) {
  const start = point(gaugeAngle(fromSpeed), radius);
  const end = point(gaugeAngle(toSpeed), radius);
  const large = gaugeAngle(toSpeed) - gaugeAngle(fromSpeed) > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${large} 1 ${end.x} ${end.y}`;
}

const TICKS = Array.from({ length: GAUGE_MAX / 10 + 1 }, (_, index) => index * 10);
const REDLINE = 300;

type GaugeProps = {
  needle: RefObject<SVGGElement | null>;
  arc: RefObject<SVGPathElement | null>;
  marks: RefObject<(SVGGElement | null)[]>;
};

export default function Gauge({ needle, arc, marks }: GaugeProps) {
  return (
    <svg viewBox="0 0 1000 1000" className="h-full w-full overflow-visible" aria-hidden="true">
      {/* trilho do arco e o arco dourado, que cresce com a velocidade */}
      <path d={arcPath(0, GAUGE_MAX, 462)} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={8} />
      <path
        ref={arc}
        d={arcPath(0, GAUGE_MAX, 462)}
        fill="none"
        stroke="#c9a227"
        strokeWidth={8}
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1}
        style={{ filter: "drop-shadow(0 0 10px rgba(201,162,39,0.8))" }}
      />

      {/* faixa vermelha do fim do mostrador */}
      <path d={arcPath(REDLINE, GAUGE_MAX, 432)} fill="none" stroke="#ff3b1f" strokeOpacity={0.55} strokeWidth={10} />

      {/* risquinhos a cada 10 km/h, maiores e com número a cada 40 */}
      {TICKS.map((speed) => {
        const major = speed % 40 === 0;
        const angle = gaugeAngle(speed);
        const outer = point(angle, 440);
        const inner = point(angle, major ? 400 : 422);
        const label = point(angle, 362);
        return (
          <g key={speed}>
            <line
              x1={outer.x}
              y1={outer.y}
              x2={inner.x}
              y2={inner.y}
              stroke={speed >= REDLINE ? "#ff6a4d" : "white"}
              strokeOpacity={major ? 0.7 : 0.28}
              strokeWidth={major ? 4 : 2}
            />
            {major && (
              <text
                x={label.x}
                y={label.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="font-wide"
                fontSize={26}
                fontWeight={800}
                fill="white"
                fillOpacity={0.45}
              >
                {speed}
              </text>
            )}
          </g>
        );
      })}

      {/* a marca que cada carro deixa no mostrador quando chega na velocidade dele */}
      {FALL_ORDER.map((carIndex, slot) => {
        const car = cars[carIndex];
        const outer = point(gaugeAngle(car.topSpeed), 500);
        const inner = point(gaugeAngle(car.topSpeed), 448);
        return (
          <g
            key={car.id}
            ref={(element) => {
              marks.current[slot] = element;
            }}
            opacity={0}
          >
            <line x1={outer.x} y1={outer.y} x2={inner.x} y2={inner.y} stroke={car.wallColor} strokeWidth={5} />
            <circle cx={outer.x} cy={outer.y} r={7} fill={car.wallColor} />
          </g>
        );
      })}

      {/* ponteiro: só a ponta de fora aparece (o carro passa pelo meio) */}
      <g ref={needle} transform={`rotate(${gaugeAngle(0)} ${CENTER} ${CENTER})`}>
        <line
          x1={CENTER}
          y1={CENTER - 250}
          x2={CENTER}
          y2={CENTER - 452}
          stroke="#f2f2f0"
          strokeWidth={6}
          strokeLinecap="round"
          style={{ filter: "drop-shadow(0 0 12px rgba(201,162,39,0.9))" }}
        />
      </g>
    </svg>
  );
}
