"use client";

import Logo from "./Logo";

type HeaderProps = {
  showLogo: boolean; // o logo só aparece aqui depois que o do loader "pousa" no lugar dele
};

// Topo fixo: só o logo e o botão do test drive. A navegação entre as seções
// fica no índice lateral (SideIndex), que não cobre a tela.
export default function Header({ showLogo }: HeaderProps) {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 bg-linear-to-b from-ink/70 via-ink/25 to-transparent">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-5 md:h-20 md:px-10">
        <a href="#topo" className="pointer-events-auto flex items-center gap-3" aria-label="TCAR Imports, voltar ao topo">
          <span id="header-logo" className={showLogo ? "opacity-100" : "opacity-0"}>
            <Logo className="text-xl md:text-2xl" />
          </span>
          <span className="hidden border-l border-white/15 pl-3 text-[10px] leading-tight uppercase tracking-[0.2em] text-white/50 sm:block">
            Conceito
            <br />
            não oficial
          </span>
        </a>

        <a
          href="#test-drive"
          className="pointer-events-auto rounded-full bg-gold px-4 py-2 text-[12px] font-semibold text-ink transition-colors hover:bg-gold-soft md:px-5 md:py-2.5 md:text-[13px]"
        >
          <span className="md:hidden">Test drive</span>
          <span className="hidden md:inline">Agendar test drive</span>
        </a>
      </div>
    </header>
  );
}
