import { cars } from "./cars";

// Matemática da corrida de 0 a 100 km/h.
// Cada carro acelera de um jeito constante até chegar a 100 km/h no tempo oficial
// dele (car.zeroToHundred). Depois segue a 100 km/h até o último chegar lá,
// e então todos freiam juntos. A mesma "curva" para todos: só o tempo muda.

const SPEED_100 = 100 / 3.6; // 100 km/h em metros por segundo
export const DISTANCE_SCALE = 0.55; // a pista 3D é mais curta que a real, para caber na tela

// Quando o último carro chega a 100 km/h (+ um respiro).
export const ALL_AT_100 = Math.max(...cars.map((car) => car.zeroToHundred)) + 0.3;
const BRAKE_TIME = 1.4; // segundos freando até parar
export const RACE_END = ALL_AT_100 + BRAKE_TIME;

// Velocidade (km/h) do carro no tempo t, só até 100.
export function speedAt(time: number, zeroToHundred: number) {
  return Math.min(Math.max(time / zeroToHundred, 0), 1) * 100;
}

// Quantos metros (na pista 3D) o carro andou desde a largada no tempo t.
export function distanceAt(time: number, zeroToHundred: number) {
  if (time <= 0) return 0;
  const T = zeroToHundred;

  // 1. Acelerando: d = a·t²/2, com a = v/T
  if (time <= T) return (0.5 * SPEED_100 * time * time * DISTANCE_SCALE) / T;

  // 2. Já a 100 km/h, até o último chegar lá
  let distance = 0.5 * SPEED_100 * T + SPEED_100 * (Math.min(time, ALL_AT_100) - T);

  // 3. Freando: a velocidade cai em linha reta até zero
  if (time > ALL_AT_100) {
    const braking = Math.min(time - ALL_AT_100, BRAKE_TIME);
    distance += SPEED_100 * (braking - (braking * braking) / (2 * BRAKE_TIME));
  }
  return distance * DISTANCE_SCALE;
}

// Tempo no formato brasileiro: 2.3 → "2,3"
export function formatSeconds(seconds: number) {
  return seconds.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}
