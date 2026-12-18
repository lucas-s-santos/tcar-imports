"use client";

import { Fragment, useEffect, useRef, useState } from "react";

type RevealTextProps = {
  text: string;
  className?: string;
};

// Título que entra palavra por palavra, subindo de trás de uma "máscara",
// quando aparece na tela pela primeira vez. Uso: <h2><RevealText text="0 a 100" /></h2>
export default function RevealText({ text, className = "" }: RevealTextProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(false);
  const words = text.split(" ");

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setShown(true);
        observer.disconnect(); // anima só uma vez
      },
      { threshold: 0.6 },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <span ref={ref} className={className}>
      {/* Para leitores de tela, o texto inteiro de uma vez */}
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, index) => (
          <Fragment key={index}>
            {/* A palavra fica escondida embaixo da caixa (overflow-hidden) e sobe para o lugar. */}
            <span className="-mb-[0.12em] inline-block overflow-hidden pb-[0.12em] align-bottom">
              <span
                className="inline-block transition-transform duration-[1100ms] ease-[cubic-bezier(0.2,0.8,0.2,1)]"
                style={{
                  transform: shown ? "none" : "translateY(110%)",
                  transitionDelay: `${index * 90}ms`,
                }}
              >
                {word}
              </span>
            </span>
            {index < words.length - 1 && " "}
          </Fragment>
        ))}
      </span>
    </span>
  );
}
