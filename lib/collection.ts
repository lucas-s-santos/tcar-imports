// Medidas das vagas da coleção (vista de cima), usadas pela cena 3D e pelo HTML
// por cima dela: assim as colunas de botões ficam exatamente em cima de cada vaga.

export const BAY_SIZE = { desktop: 3.6, mobile: 2.9 }; // largura de cada vaga, em metros
export const SIDE_MARGIN = 1.6; // desktop: espaço vazio à esquerda e à direita das vagas (metros)

// Largura total que a câmera mostra no desktop (vagas + margens).
export const DESKTOP_WIDTH = 5 * BAY_SIZE.desktop + 2 * SIDE_MARGIN;

// A margem em porcentagem da largura da tela, para o CSS.
export const SIDE_MARGIN_PERCENT = `${(SIDE_MARGIN / DESKTOP_WIDTH) * 100}%`;
