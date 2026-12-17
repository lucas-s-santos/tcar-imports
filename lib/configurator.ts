import type { Car } from "./cars";

// Escolhas do configurador para um carro.
export type CarConfig = {
  color: number; // posição da cor em car.colors
  stripes: boolean; // faixas de corrida sobre a pintura
  wall: WallMode; // parede de luz atrás do carro
  headlights: boolean;
  finish: FinishMode; // acabamento da pintura
  rim: number; // posição em RIM_OPTIONS (0 = original do modelo)
  caliper: number; // posição em CALIPER_OPTIONS (0 = original do modelo)
};

// Parede de luz: a cor de assinatura da vaga, a mesma cor da pintura ou branca.
export type WallMode = "signature" | "paint" | "white";

export const WALL_OPTIONS: { value: WallMode; label: string }[] = [
  { value: "signature", label: "Assinatura" },
  { value: "paint", label: "Cor do carro" },
  { value: "white", label: "Branca" },
];

// Acabamento da pintura: muda o quanto ela reflete (verniz) e o quanto é áspera.
export type FinishMode = "gloss" | "satin" | "matte";

export const FINISH_OPTIONS: { value: FinishMode; label: string }[] = [
  { value: "gloss", label: "Brilhante" },
  { value: "satin", label: "Acetinado" },
  { value: "matte", label: "Fosco" },
];

// Valores do material para cada acabamento (lidos pelo CarModel).
// clearcoat nunca chega a 0: assim o three.js não precisa recompilar o shader na troca.
export const FINISH_LOOK: Record<FinishMode, { metalness: number; roughness: number; clearcoat: number }> = {
  gloss: { metalness: 0.55, roughness: 0.3, clearcoat: 1 },
  satin: { metalness: 0.45, roughness: 0.5, clearcoat: 0.25 },
  matte: { metalness: 0.25, roughness: 0.78, clearcoat: 0.01 },
};

// Aros e pinças de freio. A primeira opção mantém a cor que o modelo 3D já tem.
// metalness/roughness: 1 = metal puro / 1 = sem brilho nenhum.
export type PartFinish = { name: string; hex: string | null; metalness: number; roughness: number };

export const RIM_OPTIONS: PartFinish[] = [
  { name: "Original", hex: null, metalness: 0, roughness: 0 },
  { name: "Prata", hex: "#c9ccd1", metalness: 1, roughness: 0.22 },
  { name: "Grafite", hex: "#3b3e44", metalness: 0.9, roughness: 0.35 },
  { name: "Preto brilhante", hex: "#0b0b0d", metalness: 0.5, roughness: 0.12 },
  { name: "Dourado", hex: "#c9a227", metalness: 1, roughness: 0.28 },
  { name: "Bronze", hex: "#7a4e26", metalness: 1, roughness: 0.32 },
];

export const CALIPER_OPTIONS: PartFinish[] = [
  { name: "Original", hex: null, metalness: 0, roughness: 0 },
  { name: "Vermelho", hex: "#c8102e", metalness: 0.2, roughness: 0.35 },
  { name: "Amarelo", hex: "#f2c200", metalness: 0.2, roughness: 0.35 },
  { name: "Azul", hex: "#1c69d4", metalness: 0.2, roughness: 0.35 },
  { name: "Verde", hex: "#1f8a4c", metalness: 0.2, roughness: 0.35 },
  { name: "Preto", hex: "#111113", metalness: 0.2, roughness: 0.4 },
];

export const DEFAULT_CONFIG: CarConfig = {
  color: 0,
  stripes: false,
  wall: "signature",
  headlights: true,
  finish: "gloss",
  rim: 0,
  caliper: 0,
};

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
