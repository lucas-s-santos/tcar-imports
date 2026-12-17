import type { Car } from "./cars";

// Escolhas do configurador para um carro.
export type CarConfig = {
  color: number; // posição da cor em car.colors
  stripes: boolean; // faixas de corrida sobre a pintura
  wall: WallMode; // parede de luz atrás do carro
  headlights: boolean;
};

// Parede de luz: a cor de assinatura da vaga, a mesma cor da pintura ou branca.
export type WallMode = "signature" | "paint" | "white";

export const WALL_OPTIONS: { value: WallMode; label: string }[] = [
  { value: "signature", label: "Assinatura" },
  { value: "paint", label: "Cor do carro" },
  { value: "white", label: "Branca" },
];

export const DEFAULT_CONFIG: CarConfig = { color: 0, stripes: false, wall: "signature", headlights: true };

const WHITE_WALL = "#f2efe8";

// Cor final da parede, de acordo com a escolha.
export function wallColorFor(car: Car, config: CarConfig) {
  if (config.wall === "paint") return car.colors[config.color].hex;
  if (config.wall === "white") return WHITE_WALL;
  return car.wallColor;
}

// Vistas da câmera. "spin" gira o carro na plataforma a partir da pose de 3/4;
// "tilt" levanta a câmera (1.45 ≈ olhando de cima).
export const CAMERA_VIEWS = [
  { label: "3/4", spin: 0, tilt: 0.2 },
  { label: "Frente", spin: Math.PI / 4, tilt: 0.1 },
  { label: "Lado", spin: -Math.PI / 4, tilt: 0.08 },
  { label: "Trás", spin: (Math.PI * 5) / 4, tilt: 0.16 },
  { label: "Topo", spin: -Math.PI / 4, tilt: 1.45 },
];

// Outras seções (ex.: a coleção vista de cima) pedem para abrir o configurador
// de um carro disparando este evento. Quem escuta é o Experience, que leva a página
// até a vaga do carro e abre o configurador lá.
const OPEN_EVENT = "tcar:abrir-configurador";

export function requestConfigurator(carIndex: number) {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: carIndex }));
}

export function onConfiguratorRequest(callback: (carIndex: number) => void) {
  const listener = (event: Event) => callback((event as CustomEvent<number>).detail);
  window.addEventListener(OPEN_EVENT, listener);
  return () => window.removeEventListener(OPEN_EVENT, listener);
}
