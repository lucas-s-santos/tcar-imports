import { MathUtils, Vector3, type Color } from "three";

// O hero e o showroom são o MESMO cenário 3D: a câmera sai da frente dos carros,
// atravessa o túnel de arcos dourados e visita uma vaga por carro.
// Este arquivo guarda as medidas desse cenário, a posição da rolagem e a
// câmera do configurador.

// ---------- Rolagem ----------

// Onde a rolagem está, em "blocos" da página:
// 0 = topo do hero, 1 = entrada do túnel, 2 = vaga do 1º carro, 3 = vaga do 2º...
// É um objeto comum (e não um state do React) porque muda a cada frame da rolagem;
// a câmera lê este valor dentro do useFrame.
export const stageScroll = { at: 0 };

export const FIRST_BAY_BLOCK = 2; // o bloco 2 é o da primeira vaga
export const BAY_HOLD = 0.55; // parte de cada bloco em que a câmera fica parada na vaga

// No fim do túnel o salão "acende": luzes do teto abrem e as paredes das vagas
// ligam uma depois da outra. Isto diz quando cada uma acende (0 = apagada, 1 = acesa).
export function hallLightUp(order: number) {
  const start = 1.15 + order * 0.07;
  return MathUtils.smoothstep(stageScroll.at, start, start + 0.18);
}

// ---------- Túnel de arcos ----------

export const FIRST_ARCH_Z = -9;
export const ARCH_SPACING = 3;
export const ARCH_COUNT = 11;
export const TUNNEL_END_Z = FIRST_ARCH_Z - ARCH_SPACING * (ARCH_COUNT - 1); // último arco

// ---------- Vagas ----------

const BAY_X = 7.4; // distância do meio do corredor até o carro da vaga
const FIRST_BAY_Z = TUNNEL_END_Z - 8;
const BAY_SPACING = 9;

// Depois do túnel, as vagas alternam esquerda e direita.
// Dentro da vaga, usamos coordenadas "locais": o carro fica no (0, 0, 0),
// a parede de luz atrás dele (z negativo) e o corredor na frente (z positivo).
export function bayPlacement(index: number) {
  const side = index % 2 === 0 ? -1 : 1; // -1 = esquerda, 1 = direita
  return {
    position: new Vector3(side * BAY_X, 0, FIRST_BAY_Z - BAY_SPACING * index),
    rotationY: side === -1 ? Math.PI / 2 : -Math.PI / 2, // a frente da vaga olha para o corredor
  };
}

const UP = new Vector3(0, 1, 0);

// Converte um ponto da vaga (coordenadas locais) para o cenário (coordenadas do mundo).
// "out" é opcional: serve para reaproveitar um vetor dentro do useFrame.
export function bayPoint(index: number, local: [number, number, number], out = new Vector3()) {
  const { position, rotationY } = bayPlacement(index);
  return out.set(...local).applyAxisAngle(UP, rotationY).add(position);
}

// Qual vaga está em foco na rolagem e o quanto (1 = câmera parada na vaga,
// 0 = no meio do caminho entre duas vagas ou ainda no hero).
// Cada vaga tem um bloco: a câmera fica parada no começo (BAY_HOLD) e,
// no resto do bloco, vai para a próxima vaga.
export function bayFocus(at: number, bayCount: number) {
  const gap = 1 - BAY_HOLD; // trecho de viagem entre duas vagas
  const relative = at - FIRST_BAY_BLOCK;
  const index = MathUtils.clamp(Math.floor(relative + gap / 2), 0, bayCount - 1);
  const local = relative - index;

  // Quanto a rolagem saiu do trecho parado (antes ou depois dele).
  const isLast = index === bayCount - 1;
  const outside = local < 0 ? -local : isLast ? 0 : Math.max(0, local - BAY_HOLD);
  const focus = 1 - MathUtils.smoothstep(outside, 0, gap / 2);
  return { index, focus };
}

// ---------- Configurador ----------

// Câmera do configurador. Também é um objeto comum, animado pelo GSAP
// (botões de câmera) e pelo arrastar/zoom; a câmera e o carro leem no useFrame.
// - spin: quanto o carro girou na plataforma (radianos);
// - tilt: altura da câmera (0 = na altura do carro, ~1.5 = vista de cima);
// - zoom: 1 = normal, menor = mais perto;
// - shift: 1 = o carro se afasta do painel de opções, 0 = carro no meio da tela (modo cinema).
export const configView = { spin: 0, tilt: 0.2, zoom: 1, shift: 1 };
export const DEFAULT_VIEW = { spin: 0, tilt: 0.2, zoom: 1, shift: 1 };

// Cor atual da parede de luz de cada vaga (muda no configurador).
// Cada vaga escreve aqui a sua; a luz colorida do showroom (BayLight) lê.
export const bayWallColors: Color[] = [];
