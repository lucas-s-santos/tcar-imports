import { BufferAttribute, BufferGeometry, Mesh, Vector3, type Object3D } from "three";
import { fitCar } from "@/components/car/CarModel";

// Linhas de fluxo de ar (o "túnel de vento").
// 1. Medimos o perfil do carro: a altura do teto em cada ponto do comprimento.
// 2. Cada linha anda reta da frente para trás e sobe por cima do carro
//    seguindo esse perfil (mais perto do carro, mais ela sobe).

export const FLOW_START = -11; // metros: as linhas vão de x = -11 até x = 11
export const FLOW_END = 11;
const PROFILE_BINS = 120;
const SEGMENTS = 150; // pedaços de cada linha
export const LINE_COUNT = 140;

// ---------- 1. Perfil do carro ----------

const profiles = new WeakMap<Object3D, Float32Array>();
const point = new Vector3();

// Altura máxima do carro em PROFILE_BINS fatias, de FLOW_START a FLOW_END.
// Usa os vértices do modelo, já na escala e posição que o CarModel usa.
export function measureProfile(scene: Object3D) {
  const saved = profiles.get(scene);
  if (saved) return saved;

  const { scale, offset } = fitCar(scene);
  const heights = new Float32Array(PROFILE_BINS);
  scene.updateMatrixWorld(true);

  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const positions = object.geometry.attributes.position;
    // um vértice a cada três já desenha bem o perfil (e é 3x mais rápido)
    for (let i = 0; i < positions.count; i += 3) {
      point.fromBufferAttribute(positions, i).applyMatrix4(object.matrixWorld);
      // O CarModel gira o modelo 90°: o comprimento (z do modelo) vira o x da cena.
      const x = point.z * scale + offset[2];
      const y = point.y * scale + offset[1];
      const bin = Math.floor(((x - FLOW_START) / (FLOW_END - FLOW_START)) * PROFILE_BINS);
      if (bin >= 0 && bin < PROFILE_BINS && y > heights[bin]) heights[bin] = y;
    }
  });

  // Suaviza: o ar começa a subir um pouco antes do bico e desce devagar depois da traseira.
  const smooth = new Float32Array(PROFILE_BINS);
  const radius = 6;
  for (let bin = 0; bin < PROFILE_BINS; bin++) {
    let total = 0;
    let weights = 0;
    for (let k = -radius; k <= radius; k++) {
      const other = Math.min(Math.max(bin + k, 0), PROFILE_BINS - 1);
      const weight = radius + 1 - Math.abs(k);
      total += heights[other] * weight;
      weights += weight;
    }
    // nunca abaixo do carro de verdade, para a linha não atravessar a lataria
    smooth[bin] = Math.max(total / weights, heights[bin]);
  }

  profiles.set(scene, smooth);
  return smooth;
}

function profileAt(profile: Float32Array, x: number) {
  const position = ((x - FLOW_START) / (FLOW_END - FLOW_START)) * (PROFILE_BINS - 1);
  const left = Math.floor(position);
  const right = Math.min(left + 1, PROFILE_BINS - 1);
  const t = position - left;
  return profile[left] * (1 - t) + profile[right] * t;
}

// ---------- 2. Linhas ----------

type Line = { y: number; z: number; seed: number };

// Linhas espalhadas na altura (0 a 3 m, mais juntas perto do chão, onde fica o carro) e na profundidade (atrás e na frente do carro).
// Valores fixos (sem Math.random) para o desenho ser sempre o mesmo.
const lines: Line[] = Array.from({ length: LINE_COUNT }, (_, index) => {
  const t = index / (LINE_COUNT - 1);
  const wobble = Math.sin(index * 12.9898) * 43758.5453;
  const random = wobble - Math.floor(wobble); // número "aleatório" fixo entre 0 e 1
  return { y: 0.06 + Math.pow(t, 1.7) * 2.8, z: (random - 0.5) * 3.4, seed: random };
});

// Geometria com todas as linhas (um único desenho). Cada vértice guarda:
// - position: a linha reta, sem o carro;
// - aLift: quanto ela sobe por causa do carro (muda quando o carro muda);
// - aSeed: um número por linha, para os "pulsos" de ar não andarem todos juntos.
export function buildLinesGeometry() {
  const vertexCount = LINE_COUNT * SEGMENTS * 2;
  const positions = new Float32Array(vertexCount * 3);
  const seeds = new Float32Array(vertexCount);

  let vertex = 0;
  for (const line of lines) {
    for (let segment = 0; segment < SEGMENTS; segment++) {
      // cada pedaço é um par de pontos (LineSegments)
      for (const end of [segment, segment + 1]) {
        const x = FLOW_START + (end / SEGMENTS) * (FLOW_END - FLOW_START);
        positions.set([x, line.y, line.z], vertex * 3);
        seeds[vertex] = line.seed;
        vertex++;
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("aSeed", new BufferAttribute(seeds, 1));
  geometry.setAttribute("aLift", new BufferAttribute(new Float32Array(vertexCount), 1));
  geometry.setAttribute("aLiftNext", new BufferAttribute(new Float32Array(vertexCount), 1));
  return geometry;
}

// Quanto cada ponto de cada linha sobe por causa deste carro.
// Linhas baixas e perto do meio do carro sobem quase tudo; linhas altas ou
// longe do carro (z grande) quase não mudam.
export function computeLift(profile: Float32Array, target: Float32Array) {
  const top = Math.max(...profile);
  let vertex = 0;
  for (const line of lines) {
    const height = Math.min(Math.max(1 - line.y / (top + 1.8), 0), 1);
    const depth = Math.exp(-((line.z / 1.35) ** 2));
    for (let segment = 0; segment < SEGMENTS; segment++) {
      for (const end of [segment, segment + 1]) {
        const x = FLOW_START + (end / SEGMENTS) * (FLOW_END - FLOW_START);
        target[vertex++] = profileAt(profile, x) * height * depth;
      }
    }
  }
}
