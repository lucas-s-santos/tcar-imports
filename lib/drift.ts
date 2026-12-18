import {
  CubicBezierCurve3,
  CurvePath,
  LineCurve3,
  QuadraticBezierCurve3,
  Vector3,
  type Curve,
} from "three";

// Matemática do footer "drift que escreve TCAR".
// O carro faz um caminho só, de ponta a ponta. Em alguns trechos ele está de lado
// (derrapando) e os pneus de trás deixam marca no chão: são esses trechos que
// desenham as letras. Nos outros ele só dirige até a próxima letra, sem marcar.
//
// Tudo é calculado uma vez, antes da animação: o caminho vira uma lista de
// "amostras" (uma a cada 4 cm), com a posição do carro, para onde ele aponta
// e onde estão os pneus. A animação só anda nessa lista.

type Point = [number, number]; // x para a direita, y para cima (no desenho da letra)

// Cada letra tem 5 de largura e 7 de altura. Os traços estão na ordem em que o carro passa.
const LETTER_WIDTH = 5;
const LETTER_HEIGHT = 7;
const LETTER_GAP = 1.5;

// Pontos de um pedaço de elipse (para o C e a barriga do R).
function arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number, step: number): Point[] {
  const points: Point[] = [];
  const count = Math.round(Math.abs(to - from) / step);
  for (let i = 0; i <= count; i++) {
    const angle = ((from + ((to - from) * i) / count) * Math.PI) / 180;
    points.push([cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)]);
  }
  return points;
}

const LETTER_STROKES: Point[][][] = [
  // T: a barra da esquerda para a direita, depois a haste de cima para baixo
  [
    [
      [0, 7],
      [5, 7],
    ],
    [
      [2.5, 7],
      [2.5, 0],
    ],
  ],
  // C: um arco só, de cima para baixo pela esquerda
  [arc(2.6, 3.5, 2.5, 3.5, 40, 320, 20)],
  // A: as duas pernas e depois a barra do meio
  [
    [
      [0, 0],
      [2.5, 7],
      [5, 0],
    ],
    [
      [1.3, 2.6],
      [3.7, 2.6],
    ],
  ],
  // R: haste, barriga e perna, tudo de uma vez
  [
    [
      [0, 0],
      [0, 7],
      [2.8, 7],
      ...arc(2.8, 5.3, 1.7, 1.7, 90, -90, 30).slice(1),
      [1.4, 3.6],
      [5, 0],
    ],
  ],
];

// Desktop: as quatro letras em linha. Celular: duas linhas (TC em cima, AR embaixo).
export type DriftLayout = "row" | "grid";

function letterOffsets(layout: DriftLayout): Point[] {
  const step = LETTER_WIDTH + LETTER_GAP;
  if (layout === "row") return [0, 1, 2, 3].map((i) => [i * step, 0]);
  const rowGap = LETTER_HEIGHT + 2.5;
  return [
    [0, rowGap],
    [step, rowGap],
    [0, 0],
    [step, 0],
  ];
}

// Do desenho da letra para o chão da cena 3D: centralizado e com o "para cima"
// da letra virado para longe da câmera (-Z).
function toWorld(point: Point, center: Point) {
  return new Vector3(point[0] - center[0], 0, -(point[1] - center[1]));
}

// Traço com os cantos arredondados (o carro não faz curva em ângulo reto).
function addRoundedStroke(path: CurvePath<Vector3>, pens: boolean[], points: Vector3[]) {
  let current = points[0];
  for (let i = 1; i < points.length - 1; i++) {
    const corner = points[i];
    const before = points[i - 1];
    const after = points[i + 1];
    const radius = Math.min(0.9, corner.distanceTo(before) * 0.45, corner.distanceTo(after) * 0.45);
    const enter = corner.clone().lerp(before, radius / corner.distanceTo(before));
    const exit = corner.clone().lerp(after, radius / corner.distanceTo(after));
    path.add(new LineCurve3(current, enter));
    path.add(new QuadraticBezierCurve3(enter, corner, exit));
    pens.push(true, true);
    current = exit;
  }
  path.add(new LineCurve3(current, points[points.length - 1]));
  pens.push(true);
}

// Ligação sem marca entre o fim de um traço e o começo do próximo: uma curva suave
// que sai na direção em que o carro vinha e chega na direção do próximo traço.
function addLink(path: CurvePath<Vector3>, pens: boolean[], from: Vector3, fromDir: Vector3, to: Vector3, toDir: Vector3) {
  const handle = Math.min(Math.max(from.distanceTo(to) * 0.6, 2.8), 7);
  path.add(
    new CubicBezierCurve3(
      from,
      from.clone().addScaledVector(fromDir, handle),
      to.clone().addScaledVector(toDir, -handle),
      to,
    ),
  );
  pens.push(false);
}

export type DriftSample = {
  x: number; // eixo de trás do carro, no chão
  z: number;
  heading: number; // para onde o carro aponta (rotation.y)
  pen: boolean; // derrapando e marcando o chão?
  left: Vector3; // pneu de trás esquerdo
  right: Vector3; // pneu de trás direito
};

export type Drive = {
  samples: DriftSample[];
  step: number; // distância entre duas amostras
  bounds: { width: number; depth: number }; // tamanho do desenho, para enquadrar a câmera
};

const STEP = 0.04;
const REAR_TRACK = 0.8; // metade da distância entre os pneus de trás

// Monta o caminho inteiro e calcula a derrapagem ao longo dele.
export function buildDrive(layout: DriftLayout): Drive {
  const offsets = letterOffsets(layout);
  const maxX = Math.max(...offsets.map(([x]) => x)) + LETTER_WIDTH;
  const maxY = Math.max(...offsets.map(([, y]) => y)) + LETTER_HEIGHT;
  const center: Point = [maxX / 2, maxY / 2];

  // traços já no chão da cena
  const strokes = LETTER_STROKES.flatMap((letter, index) =>
    letter.map((stroke) =>
      stroke.map(([x, y]) => toWorld([x + offsets[index][0], y + offsets[index][1]], center)),
    ),
  );

  const path = new CurvePath<Vector3>();
  const pens: boolean[] = [];
  const direction = (a: Vector3, b: Vector3) => b.clone().sub(a).normalize();

  // entra pela esquerda, de fora da tela
  const first = strokes[0];
  const start = new Vector3(-maxX / 2 - 10, 0, -maxY / 2 - 4);
  addLink(path, pens, start, new Vector3(1, 0, 0.2).normalize(), first[0], direction(first[0], first[1]));

  strokes.forEach((stroke, index) => {
    addRoundedStroke(path, pens, stroke);
    const end = stroke[stroke.length - 1];
    const endDir = direction(stroke[stroke.length - 2], end);
    const next = strokes[index + 1];
    if (next) addLink(path, pens, end, endDir, next[0], direction(next[0], next[1]));
    // depois da última letra, sai pela direita, vindo para perto da câmera
    else addLink(path, pens, end, endDir, new Vector3(maxX / 2 + 12, 0, maxY / 2 + 5), new Vector3(1, 0, 0.3).normalize());
  });

  return { samples: sampleDrive(path, pens), step: STEP, bounds: { width: maxX, depth: maxY } };
}

// Percorre o caminho de 4 em 4 cm e calcula a derrapagem.
// A derrapagem (drift) é o ângulo entre para onde o carro anda e para onde ele aponta:
// nas curvas o nariz vira para dentro da curva. Ela muda aos poucos (amortecida),
// como a traseira de um carro de verdade escorregando.
function sampleDrive(path: CurvePath<Vector3>, pens: boolean[]): DriftSample[] {
  const curves = path.curves as Curve<Vector3>[];
  const lengths = path.getCurveLengths(); // comprimento acumulado até o fim de cada pedaço
  const total = lengths[lengths.length - 1];
  const samples: DriftSample[] = [];
  const point = new Vector3();
  const tangent = new Vector3();
  let piece = 0;
  let drift = 0;
  let bend = 0; // curvatura suavizada (os cantos arredondados dão "trancos" pequenos)
  let lastAngle: number | null = null;
  let slideSide = 1;

  for (let distance = 0; distance <= total; distance += STEP) {
    while (piece < curves.length - 1 && distance > lengths[piece]) piece++;
    const pieceStart = piece === 0 ? 0 : lengths[piece - 1];
    const pieceLength = lengths[piece] - pieceStart;
    const u = pieceLength > 0 ? (distance - pieceStart) / pieceLength : 0;
    curves[piece].getPointAt(Math.min(u, 1), point);
    curves[piece].getTangentAt(Math.min(u, 1), tangent);
    const pen = pens[piece];

    // ângulo de para onde o carro anda (mesma conta do rotation.y do three)
    const angle = Math.atan2(-tangent.z, tangent.x);
    let turn = lastAngle === null ? 0 : angle - lastAngle;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn)); // entre -π e π
    lastAngle = angle;
    bend += (turn / STEP - bend) * (1 - Math.exp(-STEP * 4));
    const curvature = bend; // positivo = curva para a esquerda

    // Marcando: derrapa forte nas curvas e segura um pouco de lado nas retas.
    // Sem marcar: quase reto.
    let target: number;
    if (pen) {
      if (Math.abs(curvature) > 0.08) slideSide = Math.sign(curvature);
      target = Math.abs(curvature) > 0.08 ? Math.max(-0.85, Math.min(0.85, curvature * 2.2)) : 0.32 * slideSide;
    } else {
      target = Math.max(-0.25, Math.min(0.25, curvature * 0.8));
    }
    drift += (target - drift) * (1 - Math.exp(-STEP * 1.6));
    const heading = angle + drift;

    // pneus de trás: para os lados do carro, a partir do eixo de trás
    const sideX = Math.sin(heading) * REAR_TRACK;
    const sideZ = Math.cos(heading) * REAR_TRACK;
    samples.push({
      x: point.x,
      z: point.z,
      heading,
      pen,
      left: new Vector3(point.x - sideX, 0, point.z - sideZ),
      right: new Vector3(point.x + sideX, 0, point.z + sideZ),
    });
  }
  return samples;
}
