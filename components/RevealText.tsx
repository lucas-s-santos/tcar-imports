"use client";

import { Fragment, useEffect, useRef, useState } from "react";

type RevealTextProps = {
  text: string;
  className?: string;
  play?: boolean; // se for passado, quem manda começar é ele (e não a rolagem)
  delay?: number; // milissegundos antes da primeira letra
};

// Título que entra letra por letra, caindo de cima e quicando de leve no lugar,
// quando aparece na tela pela primeira vez. Uso: <h2><RevealText text="0 a 100" /></h2>
// Para animar de novo quando o texto muda, dê uma key diferente (o componente renasce).
export default function RevealText({ text, className = "", play, delay = 0 }: RevealTextProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState(false);
  const shown = play ?? seen;
  const words = text.split(" ");

  useEffect(() => {
    if (play !== undefined) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        observer.disconnect(); // anima só uma vez
      },
      { threshold: 0.6 },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, [play]);

  let letterIndex = 0; // conta as letras de todas as palavras, para o atraso de cada uma

  return (
    <span ref={ref} className={className}>
      {/* Para leitores de tela, o texto inteiro de uma vez */}
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, wordIndex) => (
          <Fragment key={wordIndex}>
            {/* a palavra não quebra no meio: as letras ficam juntas numa caixa */}
            <span className="inline-block whitespace-nowrap">
              {[...word].map((letter, index) => {
                const letterDelay = delay + letterIndex++ * 38;
                return (
                  <span
                    key={index}
                    className="inline-block transition-[transform,opacity] duration-[900ms] ease-[cubic-bezier(0.34,1.45,0.64,1)]"
                    style={{
                      transform: shown ? "none" : "translateY(-0.9em) rotate(-14deg)",
                      opacity: shown ? 1 : 0,
                      transitionDelay: `${letterDelay}ms`,
                    }}
                  >
                    {letter}
                  </span>
                );
              })}
            </span>
            {wordIndex < words.length - 1 && " "}
          </Fragment>
        ))}
      </span>
    </span>
  );
}
