// Testa se o navegador consegue criar um contexto WebGL.
// Se não conseguir, o site mostra uma imagem no lugar do 3D.
export function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}
