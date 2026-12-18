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
  configuring: boolean; // o configurador está aberto (na vaga activeIndex)
  cinema: boolean; // modo cinema ligado (só o carro na tela)
  onCinema: (on: boolean) => void;
  onConfigure: () => void;
  onCloseConfigurator: () => void;
  onChangeConfig: (changes: Partial<CarConfig>) => void;
  onPrevious: () => void;
  onNext: () => void;
};

// Textos do showroom, por cima do cenário 3D.
// A seção é feita de blocos vazios que dão "altura de rolagem" para a câmera andar:
// um bloco para o túnel e um para cada vaga (id vaga-<carro>, usado pelos botões).
// Os painéis ficam grudados na tela (sticky) durante a seção inteira.
// Na vaga, "Configurar este carro" abre o configurador ali mesmo, sem sair do showroom.
export default function Showroom(props: ShowroomProps) {
  const { isMobile, activeIndex, panelVisible, navVisible, configs, configuring, cinema } = props;
  const car = cars[activeIndex];

  return (
    <section id="showroom" aria-label="Showroom" className="pointer-events-none relative z-10">
      <div className="absolute inset-0">
        <div className="sticky top-0 h-svh">
          {/* Modo vaga: escurece o lado do texto para ele ficar legível sobre o 3D */}
          <div
            className={`absolute inset-0 bg-linear-to-t from-ink/95 via-ink/40 to-transparent transition-opacity duration-700 md:bg-linear-to-r md:from-ink/85 md:via-ink/20 ${
              navVisible && !configuring ? "opacity-100" : "opacity-0"
            }`}
          />

          <div className="absolute inset-x-5 bottom-24 md:inset-x-10 md:bottom-32">
            <CarPanel car={car} visible={panelVisible && !configuring} onConfigure={props.onConfigure} />
          </div>

          <div
            className={`absolute inset-x-5 bottom-6 transition-opacity duration-700 md:inset-x-10 md:bottom-8 ${
              navVisible && !configuring ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            <ShowroomNav activeIndex={activeIndex} />
          </div>

          {/* Modo cinema: no lugar dos painéis do configurador */}
          {configuring && cinema && (
            <CinemaOverlay
              car={car}
              config={configs[activeIndex]}
              isMobile={isMobile}
              onExit={() => props.onCinema(false)}
            />
          )}

          {/* Modo configurador */}
          {configuring && !cinema && (
            <>
              <div className="absolute inset-x-0 bottom-0 h-[50svh] md:inset-auto md:top-24 md:right-6 md:bottom-6 md:h-auto md:w-[380px]">
                <ConfigPanel
                  car={car}
                  config={configs[activeIndex]}
                  onChange={props.onChangeConfig}
                  onClose={props.onCloseConfigurator}
                  onCinema={() => props.onCinema(true)}
                  onPrevious={props.onPrevious}
                  onNext={props.onNext}
                />
              </div>
              <div className="absolute bottom-[calc(50svh+12px)] left-4 md:bottom-8 md:left-10">
                <CameraViews key={car.id} isMobile={isMobile} />
              </div>
            </>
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
