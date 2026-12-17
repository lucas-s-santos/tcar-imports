"use client";

import { useEffect, useMemo, useRef } from "react";
import {
  Box3,
  Color,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Vector3,
  type Group,
  type Material,
  type Object3D,
} from "three";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import gsap from "gsap";

// Todos os carros ficam com este comprimento (em metros), seja qual for a escala do .glb.
export const CAR_LENGTH = 4.6;

// Layer das peças pequenas (parafusos, emblemas, interior). A câmera principal enxerga
// a layer 0 e esta; a câmera do chão espelhado só enxerga a 0. Como o reflexo é borrado,
// ninguém nota a diferença, e cada frame fica ~15% mais rápido.
export const DETAIL_LAYER = 1;
const DETAIL_SIZE = 1.2; // metros: peças menores que isso (raio) não aparecem no reflexo

// Materiais dos faróis dianteiros, pelo nome que cada modelo usa.
const HEADLIGHT_NAMES = /front_light\.|headlight|lighta_material|m4xnme_lights|highbeam|m_emitter/i;
const HEADLIGHT_ON = 3; // brilho do farol aceso (acima de 1, o bloom faz brilhar)

// Valores que mudam a pintura de um carro. Um objeto por carro, dividido por
// todos os materiais "Paint" dele (o Revuelto tem dois).
type PaintUniforms = {
  uStripes: { value: number }; // 0 = sem faixas, 1 = com faixas (no meio, as faixas aparecem aos poucos)
  uStripeColor: { value: Color };
  uCarInverse: { value: Matrix4 }; // converte a posição do mundo para a posição dentro do carro
};

// Cria a pintura do carro: cor escolhida + verniz (clearcoat) para o reflexo de showroom.
// Mantém o nome original ("Paint", "Paint_2"...) para achar depois.
// As faixas de corrida são desenhadas no shader: os modelos não têm um mapa (UV) que sirva
// para isso, então medimos a distância de cada ponto até o meio do carro e pintamos
// as duas faixas onde essa distância fica entre 6 e 32 cm.
function makePaint(original: Material, uniforms: PaintUniforms) {
  const source = original as MeshStandardMaterial;
  const paint = new MeshPhysicalMaterial({
    name: original.name,
    metalness: 0.55,
    roughness: 0.3,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    normalMap: source.normalMap ?? null,
    aoMap: source.aoMap ?? null,
  });

  paint.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    // Vertex: calcula a posição do ponto dentro do carro.
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform mat4 uCarInverse;\nvarying vec3 vCarPosition;")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvCarPosition = (uCarInverse * modelMatrix * vec4(transformed, 1.0)).xyz;",
      );

    // Fragment: mistura a cor da faixa onde o ponto está dentro das faixas.
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float uStripes;\nuniform vec3 uStripeColor;\nvarying vec3 vCarPosition;",
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float fromCenter = abs(vCarPosition.x); // distância até o meio do carro (metros)
        float edge = fwidth(fromCenter);         // borda suave, sem serrilhado
        float stripe = smoothstep(0.06 - edge, 0.06 + edge, fromCenter)
                     * (1.0 - smoothstep(0.32 - edge, 0.32 + edge, fromCenter));
        diffuseColor.rgb = mix(diffuseColor.rgb, uStripeColor, stripe * uStripes);`,
      );
  };
  // Todas as pinturas usam o mesmo shader: o three.js compila uma vez só.
  paint.customProgramCacheKey = () => "paint-with-stripes";
  return paint;
}

// Vidro "de verdade" (transmission) obriga o three.js a desenhar a cena inteira
// mais uma vez a cada frame. Trocamos por transparência simples: quase igual na tela
// e o hero fica ~2x mais rápido.
function simplifyGlass(material: Material) {
  const glass = material as MeshPhysicalMaterial;
  if (!glass.transmission) return;
  glass.transmission = 0;
  glass.transparent = true;
  glass.opacity = 0.3;
}

type Fit = {
  scale: number;
  offset: [number, number, number];
};

// Medições já feitas, guardadas por modelo. Enquanto os outros carros carregam,
// o React pode desenhar este carro várias vezes: assim a medição roda uma vez só.
const fits = new WeakMap<Object3D, Fit>();

// Calcula a escala e a posição que deixam o carro com CAR_LENGTH de comprimento,
// centralizado e com as rodas no chão.
export function fitCar(scene: Object3D): Fit {
  const saved = fits.get(scene);
  if (saved) return saved;

  // "true" = medição precisa, vértice por vértice. A rápida erra em modelos
  // com peças giradas (no M4 ela dava quase o dobro da altura real).
  const box = new Box3().setFromObject(scene, true);
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  const scale = CAR_LENGTH / Math.max(size.x, size.z);
  const fit: Fit = { scale, offset: [-center.x * scale, -box.min.y * scale, -center.z * scale] };

  fits.set(scene, fit);
  return fit;
}

// Faixa escura em carro claro, faixa branca em carro escuro.
// "Claro" pelo brilho que o olho percebe (o amarelo conta como claro, o vermelho não).
function stripeColorFor(paint: string) {
  const { r, g, b } = new Color(paint);
  const brightness = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return brightness > 0.3 ? new Color("#141518") : new Color("#f2f2f2");
}

type CarModelProps = {
  url: string;
  color: string;
  stripes?: boolean;
  headlights?: boolean;
  materialOverride?: Material | null; // troca todos os materiais por este (ex.: mapa de pressão do ar)
};

// Carrega o .glb (Draco), pinta a lataria e deixa o carro no tamanho padrão,
// centralizado e com as rodas no chão (y = 0). A frente aponta para +X.
// Trocar cor, faixas ou faróis anima a mudança (GSAP), sem recarregar nada.
export default function CarModel({
  url,
  color,
  stripes = false,
  headlights = true,
  materialOverride = null,
}: CarModelProps) {
  const { scene } = useGLTF(url, "/draco/");
  const root = useRef<Group>(null);

  const { scale, offset } = fitCar(scene);

  const { model, paints, lights, uniforms } = useMemo(() => {
    const uniforms: PaintUniforms = {
      uStripes: { value: 0 },
      uStripeColor: { value: new Color("#f2f2f2") },
      uCarInverse: { value: new Matrix4() },
    };
    const paints: MeshPhysicalMaterial[] = [];
    const lights: MeshStandardMaterial[] = [];

    // Troca um material do modelo pela versão deste carro (pintura ou farol).
    function swap(material: Material) {
      if (material.name.startsWith("Paint")) {
        const paint = makePaint(material, uniforms);
        paints.push(paint);
        return paint;
      }
      if (HEADLIGHT_NAMES.test(material.name)) {
        // Cópia do farol: assim acender este carro não acende o mesmo carro em outra seção.
        const light = (material as MeshStandardMaterial).clone();
        light.emissive.set("#fff6e8");
        lights.push(light);
        return light;
      }
      return material;
    }

    // 1. Clona o modelo para poder mostrar o mesmo carro em mais de uma seção.
    const model = scene.clone(true);

    // 2. Troca pintura e faróis, simplifica os vidros e separa as peças pequenas na DETAIL_LAYER.
    model.updateMatrixWorld(true);
    model.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      [object.material].flat().forEach(simplifyGlass);

      object.geometry.computeBoundingSphere();
      const radius = object.geometry.boundingSphere!.radius * object.matrixWorld.getMaxScaleOnAxis() * scale;
      if (radius < DETAIL_SIZE) object.layers.set(DETAIL_LAYER);

      object.material = Array.isArray(object.material) ? object.material.map(swap) : swap(object.material);
    });

    return { model, paints, lights, uniforms };
  }, [scene, scale]);

  // Cor da pintura: anima de uma cor para a outra.
  useEffect(() => {
    const target = new Color(color);
    paints.forEach((paint) => {
      // Na primeira vez a cor entra direto; depois, com transição.
      const duration = paint.userData.painted ? 0.9 : 0;
      paint.userData.painted = true;
      gsap.to(paint.color, { r: target.r, g: target.g, b: target.b, duration, ease: "power2.inOut" });
    });
    uniforms.uStripeColor.value.copy(stripeColorFor(color));
  }, [color, paints, uniforms]);

  // Faixas: aparecem e somem aos poucos.
  useEffect(() => {
    gsap.to(uniforms.uStripes, { value: stripes ? 1 : 0, duration: 0.6, ease: "power2.out" });
  }, [stripes, uniforms]);

  // Faróis: acendem e apagam com uma pequena animação.
  useEffect(() => {
    gsap.to(lights, { emissiveIntensity: headlights ? HEADLIGHT_ON : 0, duration: 0.4, ease: "power2.out" });
  }, [headlights, lights]);

  // Material especial no carro inteiro (ou volta aos materiais normais).
  // O material original de cada peça fica guardado em userData para poder voltar.
  useEffect(() => {
    model.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.userData.original ??= object.material;
      object.material = materialOverride ?? object.userData.original;
    });
  }, [model, materialOverride]);

  // As faixas são medidas a partir do meio do carro: o shader precisa saber onde o carro está.
  useFrame(() => {
    uniforms.uCarInverse.value.copy(root.current!.matrixWorld).invert();
  });

  return (
    // Os modelos vêm com o comprimento no eixo Z: giramos 90° para a frente apontar para +X.
    <group ref={root} rotation={[0, Math.PI / 2, 0]}>
      <group scale={scale} position={offset}>
        <primitive object={model} />
      </group>
    </group>
  );
}
