// Marca da TCAR deste conceito: contorno de um carro em linha + "TCAR IMPORTS".
// Não é o logo oficial da loja. O mesmo desenho aparece grande no loader e pequeno no header.

type CarOutlineProps = {
  className?: string;
};

// Cada traço usa pathLength={1}: assim o loader anima todos de 0 a 1,
// sem precisar saber o comprimento real de cada linha.
export function CarOutline({ className = "" }: CarOutlineProps) {
  return (
    <svg
      viewBox="0 0 200 56"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Carroceria: traseira à esquerda, frente à direita */}
      <path
        data-draw
        pathLength={1}
        d="M10 44 C9 37 13 33 22 32 L58 27 C78 15 104 11 126 15 C142 18 158 26 174 30 C187 33 194 37 194 43 L177 44 A13 13 0 0 0 151 44 L61 44 A13 13 0 0 0 35 44 Z"
      />
      {/* Vidros */}
      <path data-draw pathLength={1} d="M70 28 C86 19 106 16 124 19 L136 25 Z" />
      {/* Rodas */}
      <circle data-draw pathLength={1} cx="48" cy="45" r="9.5" />
      <circle data-draw pathLength={1} cx="164" cy="45" r="9.5" />
    </svg>
  );
}

type LogoProps = {
  className?: string;
};

export default function Logo({ className = "" }: LogoProps) {
  return (
    <span className={`inline-flex flex-col items-start ${className}`}>
      <CarOutline className="-mb-[0.1em] w-[2.6em] text-gold" />
      <span className="inline-flex items-baseline gap-1.5">
        <span data-letters className="font-wide font-extrabold tracking-[-0.02em]">
          TCAR
        </span>
        <span data-letters className="text-[0.42em] font-medium uppercase tracking-[0.3em] text-gold">
          Imports
        </span>
      </span>
    </span>
  );
}
