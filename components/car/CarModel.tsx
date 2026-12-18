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
import { FINISH_LOOK, RIM_OPTIONS, CALIPER_OPTIONS, type FinishMode, type PartFinish } from "@/lib/configurator";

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

// Vidros das janelas (cada modelo chama de um jeito). Viram um vidro escuro que reflete
// o estúdio; a película (Original, Fumê, Black) muda o quanto ele escurece.
const WINDOW_NAMES = /glass_windows|^windows$|^glass$|window_material|^m_glass(clear|side|dark)$|^m4xnme_glassclear$/i;

// Aros e pinças: no Blender, cada modelo ganhou um material "Rim" (aro) e um "Caliper"
// (pinça de freio). Veja scripts/modelos/separar-rodas.py.
const RIM_NAME = /^rim/i;
const CALIPER_NAME = /^caliper/i;

// Cópia de um aro ou pinça, guardando a aparência original para a opção "Original".
function makePart(material: Material) {
  const part = (material as MeshStandardMaterial).clone();
  part.userData.original = {
    color: part.color.clone(),
    map: part.map,
    metalness: part.metalness,
    roughness: part.roughness,
  };
  return part;
}

// Aplica uma opção de cor (ou volta ao original) com transição.
function paintParts(parts: MeshStandardMaterial[], option: PartFinish) {
  parts.forEach((part) => {
    const original = part.userData.original;
    const useOriginal = option.hex === null;

    // A textura original (se tiver) só fica na opção "Original": cor lisa nas outras.
    const map = useOriginal ? original.map : null;
    if (part.map !== map) {
      part.map = map;
      part.needsUpdate = true;
    }

    const color = useOriginal ? original.color : new Color(option.hex!);
    gsap.to(part.color, { r: color.r, g: color.g, b: color.b, duration: 0.6, ease: "power2.inOut" });
    gsap.to(part, {
      metalness: useOriginal ? original.metalness : option.metalness,
      roughness: useOriginal ? original.roughness : option.roughness,
      duration: 0.6,
      ease: "power2.inOut",
    });
  });
}

// Valores que mudam a pintura de um carro. Um objeto por carro, dividido por
// todos os materiais "Paint" dele (o Revuelto tem dois).
type PaintUniforms = {
  uStripes: { value: number }; // 0 = sem faixas, 1 = com faixas (no meio, as faixas aparecem aos poucos)
  uStripeColor: { value: Color };
  uCarInverse: { value: Matrix4 }; // converte a posição do mundo para a posição dentro do carro
  uSweep: { value: number }; // troca de cor: 0 = começou (cor antiga), 1 = terminou (cor nova)
  uOldColor: { value: Color }; // cor antiga, que a nova vai cobrindo
};

// Troca de cor: a cor nova "passa" pelo carro da frente para trás, com uma linha
// dourada brilhando onde as duas cores se encontram.
const SWEEP_FROM = 2.6; // metros: começa um pouco antes da frente do carro...
const SWEEP_TO = -2.6; // ...e termina um pouco depois da traseira
const SWEEP_GLOW = "vec3(2.4, 1.6, 0.25)"; // dourado acima de 1: o bloom faz a linha brilhar

// Cria a pintura do carro: cor escolhida + verniz (clearcoat) para o reflexo de showroom.
// Mantém o nome original ("Paint", "Paint_2"...) para achar depois.
// As faixas de corrida são desenhadas no shader: os modelos não têm um mapa (UV) que sirva
// para isso, então medimos a distância de cada ponto até o meio do carro e pintamos
// as duas faixas onde essa distância fica entre 6 e 32 cm.
// A troca de cor usa a mesma posição: o comprimento do carro fica no eixo Z
// (frente em +Z), então a "frente da tinta nova" é só um valor de Z que vai diminuindo.
function makePaint(original: Material, uniforms: PaintUniforms) {
  const source = original as MeshStandardMaterial;
  const paint = new MeshPhysicalMaterial({
    name: original.name,
    metalness: 0.55,
    roughness: 0.3,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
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
        "#include <common>\nuniform float uStripes;\nuniform vec3 uStripeColor;\nuniform float uSweep;\nuniform vec3 uOldColor;\nvarying vec3 vCarPosition;",
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        // Troca de cor: na frente da linha fica a cor nova, atrás dela a antiga.
        float sweepZ = mix(${SWEEP_FROM.toFixed(1)}, ${SWEEP_TO.toFixed(1)}, uSweep);
        float newPaint = smoothstep(sweepZ - 0.05, sweepZ + 0.05, vCarPosition.z);
        diffuseColor.rgb = mix(uOldColor, diffuseColor.rgb, newPaint);

        float fromCenter = abs(vCarPosition.x); // distância até o meio do carro (metros)
        float edge = fwidth(fromCenter);         // borda suave, sem serrilhado
        float stripe = smoothstep(0.06 - edge, 0.06 + edge, fromCenter)
                     * (1.0 - smoothstep(0.32 - edge, 0.32 + edge, fromCenter));
        diffuseColor.rgb = mix(diffuseColor.rgb, uStripeColor, stripe * uStripes);`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        // Linha dourada da troca de cor. sin(π · uSweep) = 0 no começo e no fim,
        // então ela acende e apaga sozinha.
        float line = 1.0 - smoothstep(0.0, 0.08, abs(vCarPosition.z - sweepZ));
        totalEmissiveRadiance += ${SWEEP_GLOW} * line * sin(3.14159 * uSweep);`,
      );
  };
  // Todas as pinturas usam o mesmo shader: o three.js compila uma vez só.
  paint.customProgramCacheKey = () => "paint-with-stripes";
  return paint;
}

// Vidro da janela: escuro, liso e transparente, refletindo bastante o estúdio.
function makeWindow(original: Material) {
  return new MeshPhysicalMaterial({
    name: original.name,
    color: "#07090b",
    metalness: 0,
    roughness: 0.03,
    transparent: true,
    opacity: 0.32,
    envMapIntensity: 2.2,
    depthWrite: false, // o interior aparece através do vidro
  });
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
  stripeColor?: string | null; // null = automática (contrasta com a pintura)
  tint?: number; // película: o quanto os vidros escurecem (0 a 1)
  headlights?: boolean;
  finish?: FinishMode; // brilhante, acetinado ou fosco
  rim?: PartFinish; // cor dos aros
  caliper?: PartFinish; // cor das pinças de freio
  materialOverride?: Material | null; // troca todos os materiais por este (ex.: mapa de pressão do ar)
};

// Carrega o .glb (Draco), pinta a lataria e deixa o carro no tamanho padrão,
// centralizado e com as rodas no chão (y = 0). A frente aponta para +X.
// Trocar cor, faixas ou faróis anima a mudança (GSAP), sem recarregar nada.
export default function CarModel({
  url,
  color,
  stripes = false,
  stripeColor = null,
  tint = 0.32,
  headlights = true,
  finish = "gloss",
  rim = RIM_OPTIONS[0],
  caliper = CALIPER_OPTIONS[0],
  materialOverride = null,
}: CarModelProps) {
  const { scene } = useGLTF(url, "/draco/");
  const root = useRef<Group>(null);

  const { scale, offset } = fitCar(scene);

  const { model, paints, lights, rims, calipers, windows, uniforms } = useMemo(() => {
    const uniforms: PaintUniforms = {
      uStripes: { value: 0 },
      uStripeColor: { value: new Color("#f2f2f2") },
      uCarInverse: { value: new Matrix4() },
      uSweep: { value: 1 },
      uOldColor: { value: new Color() },
    };
    const paints: MeshPhysicalMaterial[] = [];
    const lights: MeshStandardMaterial[] = [];
    const rims: MeshStandardMaterial[] = [];
    const calipers: MeshStandardMaterial[] = [];
    const windows: MeshPhysicalMaterial[] = [];

    // Troca um material do modelo pela versão deste carro (pintura, farol, aro ou pinça).
    function swap(material: Material) {
      if (RIM_NAME.test(material.name)) {
        const part = makePart(material);
        rims.push(part);
        return part;
      }
      if (CALIPER_NAME.test(material.name)) {
        const part = makePart(material);
        calipers.push(part);
        return part;
      }
      if (WINDOW_NAMES.test(material.name)) {
        const glass = makeWindow(material);
        windows.push(glass);
        return glass;
      }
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

    return { model, paints, lights, rims, calipers, windows, uniforms };
  }, [scene, scale]);

  // Cor da pintura. Na primeira vez a cor entra direto; depois, a cor nova
  // passa pelo carro da frente para trás (veja makePaint).
  const painted = useRef(false);
  const lastChange = useRef(0);
  useEffect(() => {
    if (paints.length === 0) return;
    const sweep = uniforms.uSweep;

    // Mudanças muito seguidas (arrastando a barra de cor) entram direto, sem a passada.
    const now = performance.now();
    const dragging = now - lastChange.current < 250;
    lastChange.current = now;

    if (dragging) {
      gsap.killTweensOf(sweep);
      gsap.set(sweep, { value: 1 });
    } else if (painted.current) {
      // A cor que está na tela agora (mesmo no meio de outra troca) vira a "antiga".
      const onScreen = paints[0].color.clone().lerp(uniforms.uOldColor.value, 1 - sweep.value);
      uniforms.uOldColor.value.copy(onScreen);
      gsap.fromTo(sweep, { value: 0 }, { value: 1, duration: 1.3, ease: "power2.inOut", overwrite: true });
    }
    painted.current = true;
    paints.forEach((paint) => paint.color.set(color));
  }, [color, paints, uniforms]);

  // Cor das faixas: a escolhida, ou automática (contrasta com a pintura).
  useEffect(() => {
    uniforms.uStripeColor.value.copy(stripeColor ? new Color(stripeColor) : stripeColorFor(color));
  }, [stripeColor, color, uniforms]);

  // Película dos vidros.
  useEffect(() => {
    gsap.to(windows, { opacity: tint, duration: 0.6, ease: "power2.inOut" });
  }, [tint, windows]);

  // Acabamento: brilhante, acetinado ou fosco (muda reflexo e verniz aos poucos).
  useEffect(() => {
    gsap.to(paints, { ...FINISH_LOOK[finish], duration: 0.8, ease: "power2.inOut" });
  }, [finish, paints]);

  // Aros e pinças de freio.
  useEffect(() => paintParts(rims, rim), [rim, rims]);
  useEffect(() => paintParts(calipers, caliper), [caliper, calipers]);

  // Faixas: aparecem e somem aos poucos.
  useEffect(() => {
    gsap.to(uniforms.uStripes, { value: stripes ? 1 : 0, duration: 0.6, ease: "power2.out" });
  }, [stripes, uniforms]);

  // Faróis: acendem rápido (como lâmpada de verdade) e apagam um pouco mais devagar.
  useEffect(() => {
    gsap.to(lights, {
      emissiveIntensity: headlights ? HEADLIGHT_ON : 0,
      duration: headlights ? 0.08 : 0.3,
      ease: "power2.out",
      overwrite: true,
    });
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
