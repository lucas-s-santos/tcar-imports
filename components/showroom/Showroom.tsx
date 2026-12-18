import { cars } from "@/lib/cars";
import type { CarConfig } from "@/lib/configurator";
import CameraViews from "./CameraViews";
import CarPanel from "./CarPanel";
import CinemaOverlay from "./CinemaOverlay";
import ConfigPanel from "./ConfigPanel";
import ShowroomNav from "./ShowroomNav";

type ShowroomProps = {
  isMobile: boolean;
  activeIndex: number; // vaga em foco
  panelVisible: boolean; // a câmera está parada na vaga
  navVisible: boolean; // já entrou no showroom
  configs: CarConfig[];
  cinema: boolean; // modo cinema ligado (só o carro na tela)
  onCinema: (on: boolean) => void;
  onChangeConfig: (changes: Partial<CarConfig>) => void;
};

// Textos do showroom, por cima do cenário 3D.
// A seção é feita de blocos vazios que dão "altura de rolagem" para a câmera andar:
// um bloco para o túnel e um para cada vaga (id vaga-<carro>, usado pelos botões).
// Os painéis ficam grudados na tela (sticky) durante a seção inteira.
// Na vaga: à esquerda as informações do carro, à direita o configurador, e o carro
// no meio gira quando o usuário arrasta.
export default function Showroom(props: ShowroomProps) {
  const { isMobile, activeIndex, panelVisible, navVisible, configs, cinema } = props;
  const car = cars[activeIndex];
  const showPanels = panelVisible && !cinema;

  return (
    <section id="showroom" aria-label="Showroom" className="pointer-events-none relative z-10">
      <div className="absolute inset-0">
        <div className="sticky top-0 h-svh">
          {/* Escurece as bordas para os textos ficarem legíveis sobre o 3D */}
          <div
            className={`absolute inset-0 bg-linear-to-t from-ink/90 via-transparent to-transparent transition-opacity duration-700 md:bg-[linear-gradient(to_right,rgb(7_8_10/0.85),transparent_35%,transparent_65%,rgb(7_8_10/0.6))] ${
              navVisible && !cinema ? "opacity-100" : "opacity-0"
            }`}
          />

          {/* Informações do carro (só no desktop; no celular o nome fica no configurador) */}
          <div className="absolute bottom-28 left-10 hidden w-[min(380px,30vw)] md:block">
            <CarPanel car={car} visible={showPanels} />
          </div>

          {/* Configurador */}
          <div
            className={`absolute inset-x-0 bottom-0 h-[44svh] transition-all duration-500 md:inset-x-auto md:top-24 md:right-16 md:bottom-auto md:h-[min(560px,calc(100svh-14rem))] md:w-[360px] ${
              showPanels ? "opacity-100" : "pointer-events-none translate-y-6 opacity-0"
            }`}
          >
            <ConfigPanel
              car={car}
              config={configs[activeIndex]}
              onChange={props.onChangeConfig}
              onCinema={() => props.onCinema(true)}
            />
          </div>

          {/* Vistas do carro (girar até a frente, o lado...) */}
          <div
            className={`absolute bottom-[calc(44svh+12px)] left-4 transition-opacity duration-500 md:bottom-28 md:left-1/2 md:-translate-x-1/2 ${
              showPanels ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            <CameraViews key={car.id} isMobile={isMobile} />
          </div>

          {/* Lista das vagas embaixo (no celular, só enquanto anda entre as vagas) */}
          <div
            className={`absolute inset-x-5 bottom-6 transition-opacity duration-700 md:inset-x-10 md:bottom-8 ${
              navVisible && !cinema && !(isMobile && panelVisible) ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            <ShowroomNav activeIndex={activeIndex} />
          </div>

          {/* Modo cinema */}
          {cinema && (
            <CinemaOverlay
              car={car}
              config={configs[activeIndex]}
              isMobile={isMobile}
              onExit={() => props.onCinema(false)}
            />
          )}
        </div>
      </div>

      {/* Túnel: a câmera atravessa os arcos e chega no salão */}
      <div data-stage-block className="h-[200svh]" />

      {/* Uma vaga por carro: a câmera para no começo do bloco e depois segue para a próxima */}
      {cars.map((item) => (
        <div key={item.id} id={`vaga-${item.id}`} data-stage-block className="h-[150svh]" />
      ))}
    </section>
  );
}
