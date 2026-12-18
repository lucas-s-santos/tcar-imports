"use client";

import { useState } from "react";
import Logo from "./Logo";

// Links das seções. As seções ainda não existem viram âncoras vazias por enquanto.
const links = [
  { label: "Showroom", href: "#showroom" },
  { label: "0 a 100", href: "#corrida" },
  { label: "Velocidade", href: "#numeros" },
  { label: "A coleção", href: "#colecao" },
];

type HeaderProps = {
  showLogo: boolean; // o logo só aparece aqui depois que o do loader "pousa" no lugar dele
};

export default function Header({ showLogo }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-0 z-40 bg-linear-to-b from-ink/70 via-ink/25 to-transparent">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-5 md:h-20 md:px-10">
        <a href="#topo" className="flex items-center gap-3" aria-label="TCAR Imports, voltar ao topo">
          <span id="header-logo" className={showLogo ? "opacity-100" : "opacity-0"}>
            <Logo className="text-xl md:text-2xl" />
          </span>
          <span className="hidden border-l border-white/15 pl-3 text-[10px] leading-tight uppercase tracking-[0.2em] text-white/50 sm:block">
            Conceito
            <br />
            não oficial
          </span>
        </a>

        {/* Menu do desktop */}
        <nav className="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-[13px] text-white/70 transition-colors hover:text-white"
            >
              {link.label}
            </a>
          ))}
          <a
            href="#test-drive"
            className="rounded-full bg-gold px-5 py-2.5 text-[13px] font-semibold text-ink transition-colors hover:bg-gold-soft"
          >
            Agendar test drive
          </a>
        </nav>

        {/* Botão do menu no celular */}
        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          className="flex items-center gap-2 text-sm md:hidden"
          aria-expanded={menuOpen}
        >
          {menuOpen ? "Fechar" : "Menu"}
          <span className="flex w-5 flex-col gap-1">
            <span className={`h-px bg-white transition-transform ${menuOpen ? "translate-y-[2.5px] rotate-45" : ""}`} />
            <span className={`h-px bg-white transition-transform ${menuOpen ? "-translate-y-[2.5px] -rotate-45" : ""}`} />
          </span>
        </button>
      </div>

      {/* Menu aberto no celular */}
      {menuOpen && (
        <nav className="flex flex-col gap-1 border-t border-white/10 bg-ink/95 px-5 pt-4 pb-8 backdrop-blur md:hidden">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              className="font-wide py-3 text-2xl font-bold"
            >
              {link.label}
            </a>
          ))}
          <a
            href="#test-drive"
            onClick={() => setMenuOpen(false)}
            className="mt-4 rounded-full bg-gold py-3.5 text-center font-semibold text-ink"
          >
            Agendar test drive
          </a>
        </nav>
      )}
    </header>
  );
}
