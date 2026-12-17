// Selo obrigatório: deixa claro que o site não é oficial.
type ConceptBadgeProps = {
  className?: string;
};

export default function ConceptBadge({ className = "" }: ConceptBadgeProps) {
  return (
    <p
      className={`inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/40 px-3 py-1.5 text-[11px] text-white/70 backdrop-blur ${className}`}
    >
      <span className="size-1.5 rounded-full bg-gold" />
      Conceito não oficial · feito por Lucas Silva
    </p>
  );
}
