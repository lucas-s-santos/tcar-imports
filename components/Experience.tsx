"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { cars } from "@/lib/cars";
import { startCinema } from "@/lib/cinema";
import { DEFAULT_CONFIG, onConfiguratorRequest, type CarConfig } from "@/lib/configurator";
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

  // Configurador: escolhas de cada carro e se ele está aberto (na vaga em foco).
  const [configs, setConfigs] = useState<CarConfig[]>(() => cars.map(() => DEFAULT_CONFIG));
  const [configuring, setConfiguring] = useState(false);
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

  // ---------- Configurador ----------

  // Abre na vaga em foco: trava a rolagem e a câmera passa a girar em volta do carro.
  const openConfigurator = useCallback(() => {
    gsap.set(configView, DEFAULT_VIEW);
    lockScroll(true);
    setConfiguring(true);
  }, []);

  const closeConfigurator = useCallback(() => {
    gsap.to(configView, { ...DEFAULT_VIEW, duration: 0.8, ease: "power2.inOut" });
    lockScroll(false);
    setConfiguring(false);
    setCinema(false);
  }, []);

  // Muda uma escolha (cor, faixas, parede, faróis) do carro em foco.
  const changeConfig = useCallback(
    (changes: Partial<CarConfig>) => {
      setConfigs((current) =>
        current.map((config, index) => (index === focus.index ? { ...config, ...changes } : config)),
      );
    },
    [focus.index],
  );

  // Anterior/próximo: pula a página para a vaga do outro carro (a câmera voa até lá).
  const goToCar = useCallback(
    (step: number) => {
      const next = (focus.index + step + cars.length) % cars.length;
      gsap.set(configView, DEFAULT_VIEW);
      jumpToSection(`vaga-${cars[next].id}`);
    },
    [focus.index],
  );

  // Pedido de outra seção (ex.: clique na coleção): pula para a vaga do carro
  // e abre o configurador quando a página já estiver lá.
  useEffect(
    () =>
      onConfiguratorRequest((carIndex) => {
        jumpToSection(`vaga-${cars[carIndex].id}`);
        requestAnimationFrame(() => requestAnimationFrame(openConfigurator));
      }),
    [openConfigurator],
  );

  // Esc sai do modo cinema; se ele não estiver ligado, fecha o configurador.
  useEffect(() => {
    if (!configuring) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (cinema) setCinema(false);
      else closeConfigurator();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [configuring, cinema, closeConfigurator]);

  // ---------- Modo cinema ----------

  // Liga: a câmera passeia sozinha e o header some (o CSS lê o data-cinema do <html>).
  useEffect(() => {
    if (!cinema) return;
    const stopCinema = startCinema();
    document.documentElement.dataset.cinema = "";
    return () => {
      stopCinema();
      delete document.documentElement.dataset.cinema;
    };
  }, [cinema]);

  // A cada 4 segundos, a próxima cor da pintura (a troca passa pelo carro).
  useEffect(() => {
    if (!cinema) return;
    const timer = window.setInterval(() => {
      const colorCount = cars[focus.index].colors.length;
      changeConfig({ color: (configs[focus.index].color + 1) % colorCount });
    }, 4000);
    return () => window.clearInterval(timer);
  }, [cinema, focus.index, configs, changeConfig]);

  return (
    <div ref={wrapperRef} className="relative">
      {/* Cenário 3D: ocupa a altura toda, mas fica grudado no topo da tela */}
      <div className="absolute inset-0">
        {/* "Arraste" no cursor: no hero (olhar em volta) e no configurador (girar o carro) */}
        <div
          data-cursor={configuring || !focus.inShowroom ? "Arraste" : undefined}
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
            configIndex={configuring ? focus.index : null}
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
        configuring={configuring}
        cinema={cinema}
        onCinema={setCinema}
        onConfigure={openConfigurator}
        onCloseConfigurator={closeConfigurator}
        onChangeConfig={changeConfig}
        onPrevious={() => goToCar(-1)}
        onNext={() => goToCar(1)}
      />
    </div>
  );
}
