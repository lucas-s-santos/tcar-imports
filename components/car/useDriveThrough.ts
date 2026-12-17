"use client";

import { useEffect, useRef } from "react";
import type { Group } from "three";
import gsap from "gsap";

// Troca de carro "passando pela cena": o carro atual acelera e sai pela frente (+X)
// e o escolhido entra por trás, freando até parar no meio.
// Todos os carros ficam montados o tempo todo; os que não estão em cena esperam
// longe (AWAY metros), fora do que a câmera enxerga, então não custam nada para desenhar.
// Isso também evita travadinhas: os materiais de todos já foram compilados no começo.

export const AWAY = 40;

// Posição inicial de cada carro: o escolhido no meio, os outros esperando atrás.
export function parkedX(index: number, active: number) {
  return index === active ? 0 : -AWAY;
}

export function useDriveThrough(active: number) {
  const groups = useRef<(Group | null)[]>([]);
  const current = useRef(active);

  useEffect(() => {
    const previous = current.current;
    current.current = active;
    if (previous === active) return;

    const leaving = groups.current[previous];
    const arriving = groups.current[active];
    if (!leaving || !arriving) return;

    gsap.killTweensOf([leaving.position, arriving.position]);
    gsap.to(leaving.position, {
      x: AWAY,
      duration: 0.75,
      ease: "power2.in",
      onComplete: () => {
        leaving.position.x = -AWAY; // volta para a fila de espera
      },
    });
    gsap.fromTo(arriving.position, { x: -AWAY }, { x: 0, duration: 1.4, delay: 0.3, ease: "power3.out" });
  }, [active]);

  return groups;
}
