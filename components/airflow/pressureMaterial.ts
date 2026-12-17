import { AdditiveBlending, DoubleSide, ShaderMaterial } from "three";

// "Mapa de pressão": troca a pintura do carro por um raio-x colorido.
// Vermelho onde o ar bate de frente e empurra (para-choque, para-brisa);
// azul onde o ar passa por cima e puxa (teto, capô, traseira).
// É só uma visualização didática, calculada pela direção de cada superfície.

const vertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vToCamera;

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vNormal = normalize(mat3(modelMatrix) * normal);
    vToCamera = normalize(cameraPosition - world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vToCamera;

  void main() {
    vec3 normal = normalize(vNormal);
    // a frente do carro aponta para +X: superfícies viradas para lá "recebem" o ar
    float pressure = normal.x * 0.9 - max(normal.y, 0.0) * 0.45 + 0.1;
    vec3 pulls = vec3(0.12, 0.35, 1.0);
    vec3 pushes = vec3(1.0, 0.22, 0.12);
    vec3 color = mix(pulls, pushes, smoothstep(-0.35, 0.6, pressure));

    // bordas mais fortes que o meio (efeito de vidro / raio-x)
    float edge = 1.0 - abs(dot(normal, normalize(vToCamera)));
    float strength = 0.08 + pow(edge, 2.0) * 0.6;
    gl_FragColor = vec4(color * strength, 1.0);
  }
`;

export function makePressureMaterial() {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  });
}
