"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { cars } from "@/lib/cars";
import { startCinema } from "@/lib/cinema";
import { DEFAULT_CONFIG, onConfiguratorRequest, paintHex, type CarConfig } from "@/lib/configurator";
import { jumpToSection, lockScroll, scrollToSection } from "@/lib/scroll";
import { DEFAULT_VIEW, bayFocus, configView, stageScroll } from "@/lib/stage";
import { useIsMobile } from "@/lib/useIsMobile";
import Hero from "./hero/Hero";
import Showroom from "./showroom/Showroom";

// O 3D só carrega no navegador (three.js usa window), em um arquivo separado.
const Stage = dynamic(() => import("./stage/Stage"), { ssr: false });

type ExperienceProps = {
  started: boolean; // a cortina do loader começou a abrir
  onProgress: (progress: number) => void;
  onSceneReady: () => void;
};

// Hero + showroom + configurador: um cenário 3D "grudado" na tela (sticky) e,
// por cima dele, os blocos de texto da página. Cada bloco marcado com data-stage-block
// corresponde a um trecho do caminho da câmera (veja lib/stage.ts).
export default function Experience({ started, onProgress, onSceneReady }: ExperienceProps) {
  const isMobile = useIsMobile();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [focus, setFocus] = useState({ index: 0, visible: false, inShowroom: false });

  // Configurador: as escolhas de cada carro.
  const [configs, setConfigs] = useState<CarConfig[]>(() => cars.map(() => DEFAULT_CONFIG));
  const [cinema, setCinema] = useState(false); // modo cinema: só o carro na tela, câmera sozinha

  // O 3D só desenha enquanto o cenário está na tela. Fora dela, a rolagem fica leve.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(wrapperRef.current!);
    return () => observer.disconnect();
  }, []);

  // A cada rolagem: descobre em que bloco a tela está e quanto dele já passou.
  // Ex.: at = 2.3 → 30% do bloco 2. A câmera lê esse número (stageScroll.at).
  useEffect(() => {
    const blocks = wrapperRef.current!.querySelectorAll<HTMLElement>("[data-stage-block]");

    function update() {
      let at = blocks.length;
      for (let index = 0; index < blocks.length; index++) {
        const box = blocks[index].getBoundingClientRect();
        if (box.bottom > 0) {
          at = index + Math.min(Math.max(-box.top / box.height, 0), 1);
          break;
        }
      }
      stageScroll.at = at;

      // A sombra de baixo (que deixa o texto do hero legível) some aos poucos
      // enquanto a câmera entra no túnel, sem deixar uma "linha" na tela.
      shadeRef.current!.style.opacity = String(1 - Math.min(at / 0.6, 1));

      // O painel do showroom só muda quando a vaga muda (não a cada pixel rolado).
      const bay = bayFocus(at, cars.length);
      const next = { index: bay.index, visible: bay.focus > 0.6, inShowroom: at > 1.6 };
      setFocus((current) =>
        current.index === next.index &&
        current.visible === next.visible &&
        current.inShowroom === next.inShowroom
          ? current
          : next,
      );
    }

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  // Botão do hero e clique no arco: rola até a primeira vaga.
  // A câmera acompanha a rolagem e atravessa o corredor no caminho.
  const enterShowroom = useCallback(() => scrollToSection(`vaga-${cars[0].id}`, 3.5), []);

  // ---------- Configurador (na vaga) ----------

  // Vaga em que o carro gira quando o usuário arrasta: a que a câmera está visitando.
  const spinIndex = focus.inShowroom && focus.visible ? focus.index : null;

  // Chegou em outra vaga: o carro novo começa na pose de 3/4.
  useEffect(() => {
    gsap.set(configView, DEFAULT_VIEW);
  }, [focus.index]);

  // Muda uma escolha (cor, aros, vidros, faixas...) do carro em foco.
  const changeConfig = useCallback(
    (changes: Partial<CarConfig>) => {
      setConfigs((current) =>
        current.map((config, index) => (index === focus.index ? { ...config, ...changes } : config)),
      );
    },
    [focus.index],
  );

  // Pedido de outra seção (ex.: clique na coleção): pula para a vaga do carro.
  useEffect(
    () => onConfiguratorRequest((carIndex) => jumpToSection(`vaga-${cars[carIndex].id}`)),
    [],
  );

  // ---------- Modo cinema ----------

  // Liga: trava a rolagem, a câmera passeia sozinha em volta do carro e o header some
  // (o CSS lê o data-cinema do <html>). Desliga: tudo volta.
  useEffect(() => {
    if (!cinema) return;
    lockScroll(true);
    const stopCinema = startCinema();
    document.documentElement.dataset.cinema = "";
    return () => {
      stopCinema();
      lockScroll(false);
      delete document.documentElement.dataset.cinema;
    };
  }, [cinema]);

  // Esc sai do modo cinema.
  useEffect(() => {
    if (!cinema) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCinema(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cinema]);

  // A cada 4 segundos, a próxima cor oficial (a troca passa pelo carro).
  useEffect(() => {
    if (!cinema) return;
    const timer = window.setInterval(() => {
      const car = cars[focus.index];
      const current = car.colors.findIndex((color) => color.hex === paintHex(car, configs[focus.index]));
      changeConfig({ paint: car.colors[(current + 1) % car.colors.length].hex });
    }, 4000);
    return () => window.clearInterval(timer);
  }, [cinema, focus.index, configs, changeConfig]);

  return (
    <div ref={wrapperRef} className="relative">
      {/* Cenário 3D: ocupa a altura toda, mas fica grudado no topo da tela */}
      <div className="absolute inset-0">
        {/* Texto no cursor: no hero "Arraste" (olhar em volta), na vaga "Girar" (o carro) */}
        <div
          data-cursor={!focus.inShowroom ? "Arraste" : spinIndex !== null && !cinema ? "Girar" : undefined}
          className="sticky top-0 h-svh w-full overflow-hidden"
        >
          <Stage
            isMobile={isMobile}
            active={inView}
            started={started}
            onProgress={onProgress}
            onReady={onSceneReady}
            onEnter={enterShowroom}
            configs={configs}
            spinIndex={spinIndex}
            configIndex={cinema ? focus.index : null}
          />
          <div
            ref={shadeRef}
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%] bg-linear-to-t from-ink/90 via-ink/35 to-transparent"
          />
        </div>
      </div>

      <Hero started={started} isMobile={isMobile} onEnter={enterShowroom} />
      <Showroom
        isMobile={isMobile}
        activeIndex={focus.index}
        panelVisible={focus.visible}
        navVisible={focus.inShowroom}
        configs={configs}
        cinema={cinema}
        onCinema={setCinema}
        onChangeConfig={changeConfig}
      />
    </div>
  );
}
