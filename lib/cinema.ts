import gsap from "gsap";
import { configView } from "./stage";

// Modo cinema do configurador: os painéis somem e a câmera passeia sozinha
// em volta do carro. Feito para gravar vídeo da tela sem precisar mexer no mouse.

const SPIN_SPEED = 0.0003; // radianos por milissegundo (uma volta a cada ~21 s)
const TURN = Math.PI * 2;

// Começa o passeio. Devolve uma função que para tudo e volta a câmera ao normal.
export function startCinema() {
  // 1. O carro gira devagar na plataforma, sem parar.
  const spin = (_time: number, deltaMs: number) => {
    configView.spin += deltaMs * SPIN_SPEED;
  };
  gsap.ticker.add(spin);

  // 2. O carro vai para o meio da tela (o painel de opções sumiu).
  gsap.to(configView, { shift: 0, duration: 1.2, ease: "power3.inOut" });

  // 3. A câmera desce quase até o chão bem perto do carro, depois sobe e se afasta,
  // e repete (yoyo = vai e volta).
  const moves = gsap
    .timeline({ repeat: -1, yoyo: true, defaults: { ease: "sine.inOut" } })
    .to(configView, { tilt: 0.03, zoom: 0.72, duration: 4 })
    .to(configView, { tilt: 0.55, zoom: 1.12, duration: 5 });

  return function stopCinema() {
    gsap.ticker.remove(spin);
    moves.kill();
    // Volta para a pose de 3/4 mais próxima (sem desfazer as voltas que o carro deu).
    gsap.to(configView, {
      spin: Math.round(configView.spin / TURN) * TURN,
      tilt: 0.2,
      zoom: 1,
      shift: 1,
      duration: 1.2,
      ease: "power3.inOut",
      overwrite: true,
    });
  };
}
