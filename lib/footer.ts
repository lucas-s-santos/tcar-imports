// Medidas das letras 3D do footer e o sorteio do caminho do carro.
// Fica fora da cena 3D para a seção (HTML) também poder sortear o caminho.

export const LETTERS = ["T", "C", "A", "R"];
export const LETTER_SIZE = 2.1; // altura da fonte, em metros
export const LETTER_GAP = 0.25; // espaço entre as letras

// Largura de cada letra: (x_max − x_min) de public/fonts/tcar-letters.typeface.json,
// que está em unidades de 1/1000 do tamanho da fonte.
const GLYPH_WIDTHS = [800, 833, 903, 811];
export const LETTER_WIDTHS = GLYPH_WIDTHS.map((width) => (width / 1000) * LETTER_SIZE);

// Centro de cada letra no eixo X (a fila inteira fica centralizada no zero).
const total = LETTER_WIDTHS.reduce((sum, width) => sum + width, 0) + LETTER_GAP * (LETTERS.length - 1);
export const LETTER_X = LETTER_WIDTHS.map(
  (width, index) => -total / 2 + LETTER_WIDTHS.slice(0, index).reduce((sum, w) => sum + w + LETTER_GAP, 0) + width / 2,
);

// O carro anda numa onda que atravessa a fila de letras:
// z = amplitude · sen(0,45·x + fase) + um leve desvio para o fundo.
export type Wave = { amplitude: number; phase: number };

export function waveZ(wave: Wave, x: number) {
  return wave.amplitude * Math.sin(0.45 * x + wave.phase) + 1.2 * (x / 20);
}

// Quantas letras ficam no caminho (a onda passa perto de z = 0 no x da letra).
export function lettersInPath(wave: Wave) {
  return LETTER_X.filter((x) => Math.abs(waveZ(wave, x)) < 0.9).length;
}

// Sorteia uma onda que derrube 2 ou 3 letras (às vezes todas: 1 chance em 5).
export function randomWave(): Wave {
  const wantAll = Math.random() < 0.2;
  for (let attempt = 0; attempt < 200; attempt++) {
    const wave = { amplitude: 1.2 + Math.random() * 2.2, phase: Math.random() * Math.PI * 2 };
    const hits = lettersInPath(wave);
    if (wantAll ? hits === 4 : hits >= 2 && hits <= 3) return wave;
  }
  return { amplitude: 0.3, phase: 0 }; // quase reto: derruba todas
}
