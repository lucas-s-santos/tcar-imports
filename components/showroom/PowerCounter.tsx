// Contador de potência estilo odômetro: cada dígito é uma fita de 0 a 9
// que rola até o número certo (só CSS: translateY + transition).

type PowerCounterProps = {
  value: number;
};

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export default function PowerCounter({ value }: PowerCounterProps) {
  const digits = String(value).padStart(4, "0").split("").map(Number);

  return (
    <div className="flex items-center gap-1.5" aria-label={`${value} cv`}>
      {digits.map((digit, position) => {
        const isLast = position === digits.length - 1;
        return (
          <span
            key={position}
            aria-hidden
            className={`relative h-7 w-5 overflow-hidden rounded-[4px] text-center font-semibold leading-7 tabular-nums ${
              isLast ? "bg-gold text-ink" : "border border-white/15 text-white"
            }`}
          >
            <span
              className="absolute inset-x-0 top-0 flex flex-col transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ transform: `translateY(${-digit * 10}%)`, transitionDelay: `${position * 60}ms` }}
            >
              {DIGITS.map((number) => (
                <span key={number} className="h-7">
                  {number}
                </span>
              ))}
            </span>
          </span>
        );
      })}
      <span className="ml-1.5 text-sm font-semibold tracking-wide text-white/80">cv</span>
    </div>
  );
}
