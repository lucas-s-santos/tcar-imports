import { cars } from "./cars";

// Matemática da seção "Velocímetro que cai" (seção 6).
// A rolagem da seção vira um número de 0 a 1 (progress). Cada carro tem a sua
// "vez" na rolagem: ele cai do alto, para no meio do mostrador enquanto o ponteiro
// sobe até a velocidade máxima dele, e continua caindo até sumir embaixo.

// Ordem da queda: do mais lento para o mais rápido, para terminar no recorde.
export const FALL_ORDER = cars
  .map((_, index) => index)
  .sort((a, b) => cars[a].topSpeed - cars[b].topSpeed);

// Mostrador: de 0 a 360 km/h num arco de 240 graus, aberto embaixo.
export const GAUGE_MAX = 360;
export const GAUGE_SWEEP = 240;

// A rolagem tem uma "vez" para cada carro e mais meia no final, só com o mostrador.
const END_HOLD = 0.5;
const STEPS = cars.length + END_HOLD;

// Quanto da "vez" o carro fica com o ponteiro cravado na velocidade dele.
const HOLD = 0.3;

export type SpeedScroll = { progress: number }; // 0 = começo da seção, 1 = fim

// Onde está o carro da vez número `slot`, de -1 (entrando por cima)
// a 1 (saindo por baixo). 0 é o meio do mostrador.
export function fallPosition(progress: number, slot: number) {
  return (progress * STEPS - slot - 0.5) * 2;
}

// Altura do carro (em unidades da cena 3D) para uma posição da queda.
// u⁵ deixa o carro quase parado perto do meio e rápido nas pontas;
// o pedacinho em linha reta faz ele nunca parar de vez (desce junto com a rolagem).
export function fallHeight(position: number, distance: number) {
  return -(0.15 * position + 0.85 * position ** 5) * distance;
}

// Quanto do caminho até a velocidade máxima o ponteiro já subiu (0 a 1)
// para o carro nessa posição. O último carro deixa o ponteiro cravado no final.
function needleShare(position: number, isLast: boolean) {
  if (isLast && position > 0) return 1;
  const away = Math.abs(position);
  if (away <= HOLD) return 1;
  if (away >= 1) return 0;
  const t = (away - HOLD) / (1 - HOLD);
  return 1 - t * t * (3 - 2 * t); // smoothstep invertido
}

// Velocidade que o ponteiro mostra num ponto da rolagem.
export function needleSpeed(progress: number) {
  let speed = 0;
  FALL_ORDER.forEach((carIndex, slot) => {
    const share = needleShare(fallPosition(progress, slot), slot === FALL_ORDER.length - 1);
    speed = Math.max(speed, cars[carIndex].topSpeed * share);
  });
  return speed;
}

// A vez de qual carro é agora (0 a 4).
export function activeSlot(progress: number) {
  return Math.min(Math.max(Math.floor(progress * STEPS), 0), cars.length - 1);
}

// O carro já "cravou" a marca dele no mostrador?
export function hasMarked(progress: number, slot: number) {
  return fallPosition(progress, slot) >= -HOLD;
}

// Ângulo (graus, 0 = para cima, sentido horário) de uma velocidade no mostrador.
export function gaugeAngle(speed: number) {
  return -GAUGE_SWEEP / 2 + (GAUGE_SWEEP * Math.min(speed, GAUGE_MAX)) / GAUGE_MAX;
}
