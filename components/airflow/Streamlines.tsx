"use client";

import { useEffect, useMemo } from "react";
import {
  AdditiveBlending,
  Color,
  Plane,
  Raycaster,
  ShaderMaterial,
  Vector2,
  Vector3,
  type BufferAttribute,
  type BufferGeometry,
  type Camera,
} from "three";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import gsap from "gsap";
import { cars } from "@/lib/cars";
import { buildLinesGeometry, computeLift, measureProfile } from "./flowLines";

// As linhas de ar desenhadas na tela. O "movimento" é feito no shader:
// cada linha tem pulsos claros que andam da frente do carro para trás (uTime),
// e o mouse/dedo empurra as linhas para longe dele (uPointer).

const vertexShader = /* glsl */ `
  attribute float aSeed;
  attribute float aLift;
  attribute float aLiftNext;
  uniform float uBlend;
  uniform vec2 uPointer;
  uniform float uPointerStrength;
  varying float vX;
  varying float vSeed;

  void main() {
    vec3 p = position;
    // sobe por cima do carro (mistura o carro anterior com o novo durante a troca)
    p.y += mix(aLift, aLiftNext, uBlend);
    // o mouse "abre" as linhas em volta dele
    vec2 away = p.xy - uPointer;
    float push = exp(-dot(away, away) / 0.7) * uPointerStrength;
    p.y += sign(away.y) * push * 0.6;

    vX = p.x;
    vSeed = aSeed;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform vec3 uHead;
  varying float vX;
  varying float vSeed;

  void main() {
    // pulso: começa forte e vai sumindo para trás, andando para -X
    float phase = fract(vX * 0.07 + uTime * (0.45 + vSeed * 0.35) + vSeed * 9.0);
    float pulse = pow(1.0 - phase, 9.0);
    // as pontas das linhas somem aos poucos
    float ends = smoothstep(11.0, 6.5, abs(vX));
    float strength = (0.06 + pulse * 0.85) * ends;
    gl_FragColor = vec4(mix(uColor, uHead, pulse) * strength, 1.0);
  }
`;

const raycaster = new Raycaster();
const wallPlane = new Plane(new Vector3(0, 0, 1), 0); // plano z = 0, onde o mouse "toca" o ar
const hit = new Vector3();
const lastPointer = new Vector2(99, 99);

// As linhas saem de onde estão agora e vão até o perfil do carro novo.
function blendToProfile(geometry: BufferGeometry, material: ShaderMaterial, profile: Float32Array) {
  const lift = geometry.attributes.aLift as BufferAttribute;
  const next = geometry.attributes.aLiftNext as BufferAttribute;
  const blend = material.uniforms.uBlend;

  // onde as linhas estão agora vira o ponto de partida...
  for (let i = 0; i < lift.count; i++) {
    lift.array[i] = lift.array[i] + (next.array[i] - lift.array[i]) * blend.value;
  }
  // ...e o perfil do carro novo vira o destino.
  computeLift(profile, next.array as Float32Array);
  lift.needsUpdate = true;
  next.needsUpdate = true;

  blend.value = 0;
  return gsap.to(blend, { value: 1, duration: 1.6, delay: 0.3, ease: "power2.inOut" });
}

// A cada frame: anda o tempo dos pulsos e acompanha o mouse.
function updateFlow(material: ShaderMaterial, pointer: Vector2, camera: Camera, delta: number) {
  const uniforms = material.uniforms;
  uniforms.uTime.value += delta;

  // O mouse mexeu? Acha o ponto no plano do carro e liga o empurrão (que some sozinho).
  if (!pointer.equals(lastPointer)) {
    lastPointer.copy(pointer);
    raycaster.setFromCamera(pointer, camera);
    if (raycaster.ray.intersectPlane(wallPlane, hit)) {
      uniforms.uPointer.value.set(hit.x, hit.y);
      uniforms.uPointerStrength.value = Math.min(uniforms.uPointerStrength.value + 0.25, 1);
    }
  }
  uniforms.uPointerStrength.value *= Math.exp(-delta * 1.2);
}

type StreamlinesProps = {
  active: number; // índice do carro em cena
};

export default function Streamlines({ active }: StreamlinesProps) {
  const models = useGLTF(
    cars.map((car) => car.model!),
    "/draco/",
  );
  const profiles = useMemo(() => models.map((model) => measureProfile(model.scene)), [models]);
  const geometry = useMemo(() => buildLinesGeometry(), []);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uBlend: { value: 1 },
          uPointer: { value: new Vector2(99, 99) },
          uPointerStrength: { value: 0 },
          uColor: { value: new Color(0.42, 0.47, 0.56) },
          uHead: { value: new Color(1.0, 0.84, 0.45) },
        },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    [],
  );

  // Troca de carro: as linhas passam do perfil antigo para o novo aos poucos.
  useEffect(() => {
    const tween = blendToProfile(geometry, material, profiles[active]);
    return () => {
      tween.kill();
    };
  }, [active, geometry, material, profiles]);

  useFrame(({ pointer, camera }, delta) => updateFlow(material, pointer, camera, delta));

  return <lineSegments geometry={geometry} material={material} frustumCulled={false} />;
}
