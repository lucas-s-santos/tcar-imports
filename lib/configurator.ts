import type { Car } from "./cars";

// Escolhas do configurador para um carro.
export type CarConfig = {
  paint: string | null; // cor da pintura (#rrggbb); null = a primeira cor oficial do carro
  stripes: boolean; // faixas de corrida sobre a pintura
  stripeColor: number; // posição em STRIPE_OPTIONS (0 = automática)
  wall: WallMode; // parede de luz atrás do carro
  headlights: boolean;
  finish: FinishMode; // acabamento da pintura
  rim: number; // posição em RIM_OPTIONS (0 = original do modelo)
  caliper: number; // posição em CALIPER_OPTIONS (0 = original do modelo)
  tint: number; // posição em TINT_OPTIONS (película dos vidros)
};

// Cor da pintura escolhida (ou a primeira cor oficial, se ainda não escolheu).
export function paintHex(car: Car, config: CarConfig) {
  return config.paint ?? car.colors[0].hex;
}

// Nome da cor: o nome oficial, se for uma das cores do carro, ou "Personalizada".
export function paintName(car: Car, config: CarConfig) {
  const hex = paintHex(car, config).toLowerCase();
  return car.colors.find((color) => color.hex.toLowerCase() === hex)?.name ?? "Personalizada";
}

// Parede de luz: a cor de assinatura da vaga, a mesma cor da pintura ou branca.
export type WallMode = "signature" | "paint" | "white";

export const WALL_OPTIONS: { value: WallMode; label: string }[] = [
  { value: "signature", label: "Assinatura" },
  { value: "paint", label: "Cor do carro" },
  { value: "white", label: "Branca" },
];

// Acabamento da pintura: muda o quanto ela reflete (verniz) e o quanto é áspera.
export type FinishMode = "gloss" | "metallic" | "satin" | "matte";

export const FINISH_OPTIONS: { value: FinishMode; label: string }[] = [
  { value: "gloss", label: "Sólida" },
  { value: "metallic", label: "Metálica" },
  { value: "satin", label: "Acetinada" },
  { value: "matte", label: "Fosca" },
];

// Valores do material para cada acabamento (lidos pelo CarModel).
// - metalness/roughness: a tinta de baixo (metálica = cheia de flocos de metal, que espalham a luz);
// - clearcoat: o verniz por cima, liso como espelho.
// clearcoat nunca chega a 0: assim o three.js não precisa recompilar o shader na troca.
export const FINISH_LOOK: Record<FinishMode, { metalness: number; roughness: number; clearcoat: number }> = {
  gloss: { metalness: 0.15, roughness: 0.32, clearcoat: 1 },
  metallic: { metalness: 0.85, roughness: 0.38, clearcoat: 1 },
  satin: { metalness: 0.45, roughness: 0.5, clearcoat: 0.2 },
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

// Película dos vidros: quanto o vidro escurece (opacity) e a cor do vidro.
export const TINT_OPTIONS = [
  { label: "Original", opacity: 0.32 },
  { label: "Fumê", opacity: 0.62 },
  { label: "Black", opacity: 0.88 },
];

// Cor das faixas de corrida. A primeira escolhe sozinha: escura em carro claro, clara em carro escuro.
export const STRIPE_OPTIONS: { name: string; hex: string | null }[] = [
  { name: "Automática", hex: null },
  { name: "Branca", hex: "#f2f2f2" },
  { name: "Preta", hex: "#141518" },
  { name: "Dourada", hex: "#c9a227" },
  { name: "Vermelha", hex: "#c8102e" },
];

export const DEFAULT_CONFIG: CarConfig = {
  paint: null,
  stripes: false,
  stripeColor: 0,
  wall: "signature",
  headlights: true,
  finish: "metallic",
  rim: 0,
  caliper: 0,
  tint: 0,
};

const WHITE_WALL = "#f2efe8";

// Cor final da parede, de acordo com a escolha.
export function wallColorFor(car: Car, config: CarConfig) {
  if (config.wall === "paint") return paintHex(car, config);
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
