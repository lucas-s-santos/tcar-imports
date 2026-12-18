"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  MathUtils,
  Object3D,
  SRGBColorSpace,
  Vector3,
  type Group,
  type InstancedMesh,
  type MeshBasicMaterial,
} from "three";
import { useFrame } from "@react-three/fiber";
import gsap from "gsap";
import { cars } from "@/lib/cars";
import { buildDrive, type DriftLayout, type DriftSample } from "@/lib/drift";
import Car from "@/components/car/Car";
import CarShadow from "@/components/car/CarShadow";
import StudioLights from "@/components/stage/StudioLights";

// Footer: um carro faz drift no escuro e as marcas dos pneus de trás escrevem TCAR
// no chão, com fumaça saindo das rodas. Quando ele sai de cena, as marcas acendem
// em dourado, como um letreiro de neon.
// O caminho e a derrapagem são calculados uma vez em lib/drift.ts; aqui cada frame
// só anda na lista de amostras e mostra as marcas até onde o carro já passou.

const BACKGROUND = "#07080a";
const REAR_AXLE = 1.4; // do eixo de trás até o meio do carro
const SPEED_MARKING = 13; // unidades por segundo derrapando
const SPEED_DRIVING = 20; // e indo de uma letra para a outra
const GOLD = "#f0c24a";

// Uma rodada: qual carro desenha. id muda a cada vez que a pessoa pede de novo.
export type Run = { id: number; car: number };

// ---------- Marcas no chão ----------

// Faixa de triângulos seguindo um pneu. Só tem triângulos onde o carro estava marcando;
// counts[i] diz quantos índices desenhar para mostrar a marca até a amostra i (drawRange).
function buildTrack(samples: DriftSample[], wheel: "left" | "right", width: number) {
  const positions = new Float32Array(samples.length * 2 * 3);
  const indices: number[] = [];
  const counts = new Uint32Array(samples.length);
  const along = new Vector3();

  samples.forEach((sample, i) => {
    const point = sample[wheel];
    const next = samples[Math.min(i + 1, samples.length - 1)][wheel];
    const previous = samples[Math.max(i - 1, 0)][wheel];
    along.subVectors(next, previous).normalize();
    // para os lados da direção em que o pneu anda
    const sideX = -along.z * (width / 2);
    const sideZ = along.x * (width / 2);
    positions.set([point.x - sideX, 0.015, point.z - sideZ, point.x + sideX, 0.015, point.z + sideZ], i * 6);

    if (i > 0 && samples[i - 1].pen) {
      const a = (i - 1) * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    counts[i] = indices.length;
  });

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.setDrawRange(0, 0);
  return { geometry, counts };
}

// Textura redonda e suave (fumaça e luz dos faróis no chão).
function makeSoftTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d")!;
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.4, "rgba(255,255,255,0.45)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}

// Asfalto: mais claro no meio (onde as letras ficam), sumindo no escuro nas bordas.
// Com o chão um pouco claro, as marcas pretas dos pneus aparecem.
function makeFloorTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 640;
  const context = canvas.getContext("2d")!;
  const gradient = context.createRadialGradient(512, 320, 0, 512, 320, 560);
  gradient.addColorStop(0, "#26272b");
  gradient.addColorStop(0.55, "#16171a");
  gradient.addColorStop(1, BACKGROUND);
  context.fillStyle = gradient;
  context.fillRect(0, 0, 1024, 640);
  for (let i = 0; i < 9000; i++) {
    context.fillStyle = `rgba(255,255,255,${Math.random() * 0.03})`;
    context.fillRect(Math.random() * 1024, Math.random() * 640, 1.5, 1.5);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

// ---------- Fumaça ----------

const SMOKE_COUNT = 220;
const SMOKE_RATE = 70; // nuvenzinhas por segundo enquanto derrapa

type Puff = { position: Vector3; velocity: Vector3; age: number; life: number };

// De onde a fumaça sai agora (atualizado pela cena a cada frame).
type Emitter = { active: boolean; left: Vector3; right: Vector3 };

// Um único desenho (InstancedMesh) para todas as nuvenzinhas. Cada uma nasce num pneu
// de trás, sobe, cresce e some. A mistura "aditiva" soma luz: cor preta = invisível,
// então para sumir basta escurecer a cor.
function Smoke({ emitter }: { emitter: RefObject<Emitter> }) {
  const mesh = useRef<InstancedMesh>(null);
  const texture = useMemo(() => makeSoftTexture(), []);
  const puffs = useRef<Puff[]>([]);
  const state = useRef({ next: 0, pending: 0, wheel: 0 });
  const dummy = useMemo(() => new Object3D(), []);
  const color = useMemo(() => new Color(), []);

  // Cor de cada nuvenzinha (preta = invisível) já na criação, para o shader
  // ser compilado com cor por instância desde o começo.
  useLayoutEffect(() => {
    for (let i = 0; i < SMOKE_COUNT; i++) {
      mesh.current!.setColorAt(i, new Color(0, 0, 0));
      // vida 0 = livre para usar
      puffs.current.push({ position: new Vector3(), velocity: new Vector3(), age: 1, life: 0 });
    }
  }, []);

  useFrame(({ camera }, delta) => {
    const smoke = mesh.current!;
    const step = Math.min(delta, 0.05);

    // nascem novas enquanto o carro derrapa
    const source = emitter.current;
    if (source.active) {
      state.current.pending += SMOKE_RATE * step;
      while (state.current.pending >= 1) {
        state.current.pending -= 1;
        const puff = puffs.current[state.current.next];
        state.current.next = (state.current.next + 1) % SMOKE_COUNT;
        state.current.wheel = 1 - state.current.wheel;
        puff.position.copy(state.current.wheel ? source.left : source.right);
        puff.position.y = 0.3;
        puff.velocity.set(MathUtils.randFloatSpread(1.2), MathUtils.randFloat(0.6, 1.3), MathUtils.randFloatSpread(1.2));
        puff.age = 0;
        puff.life = MathUtils.randFloat(1.6, 2.6);
      }
    }

    puffs.current.forEach((puff, i) => {
      dummy.quaternion.copy(camera.quaternion); // sempre de frente para a câmera
      if (puff.life === 0 || puff.age >= puff.life) {
        dummy.scale.setScalar(0);
        color.setRGB(0, 0, 0);
      } else {
        puff.age += step;
        puff.position.addScaledVector(puff.velocity, step);
        puff.velocity.multiplyScalar(1 - step * 0.8); // o ar freia a fumaça
        const t = puff.age / puff.life;
        dummy.scale.setScalar(0.9 + t * 3.2);
        color.setScalar(0.075 * (1 - t) ** 1.5);
      }
      dummy.position.copy(puff.position);
      dummy.updateMatrix();
      smoke.setMatrixAt(i, dummy.matrix);
      smoke.setColorAt(i, color);
    });
    smoke.instanceMatrix.needsUpdate = true;
    smoke.instanceColor!.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, SMOKE_COUNT]} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} blending={AdditiveBlending} />
    </instancedMesh>
  );
}

// ---------- Cena ----------

type FooterSceneProps = {
  run: Run;
  isMobile: boolean;
  onFinish: () => void; // o carro saiu de cena e o letreiro acendeu
};

export default function FooterScene({ run, isMobile, onFinish }: FooterSceneProps) {
  const layout: DriftLayout = isMobile ? "grid" : "row";
  const drive = useMemo(() => buildDrive(layout), [layout]);
  const tracks = useMemo(
    () => ({
      marks: [buildTrack(drive.samples, "left", 0.34), buildTrack(drive.samples, "right", 0.34)],
      halo: [buildTrack(drive.samples, "left", 1.2), buildTrack(drive.samples, "right", 1.2)],
    }),
    [drive],
  );
  const floorTexture = useMemo(() => makeFloorTexture(), []);
  const poolTexture = useMemo(() => makeSoftTexture(), []);

  const carGroups = useRef<(Group | null)[]>([]);
  const pool = useRef<Group>(null);
  const glowMaterials = useRef<(MeshBasicMaterial | null)[]>([]);
  const distance = useRef(0);
  const speed = useRef(SPEED_DRIVING);
  const finished = useRef(true);
  const glow = useRef({ value: 0 });
  const emitter = useRef<Emitter>({ active: false, left: new Vector3(), right: new Vector3() });
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  // Nova rodada (ou troca de desktop/celular): apaga o letreiro e o carro sai do começo.
  useEffect(() => {
    if (run.id === 0) return; // ainda esperando a seção aparecer
    gsap.killTweensOf(glow.current);
    gsap.set(glow.current, { value: 0 });
    distance.current = 0;
    speed.current = SPEED_DRIVING;
    finished.current = false;
  }, [run, drive]);

  // Letreiro acendendo: pisca algumas vezes, como neon ligando.
  const lightUp = () => {
    gsap
      .timeline()
      .to(glow.current, { value: 0.8, duration: 0.06 })
      .to(glow.current, { value: 0.1, duration: 0.08 })
      .to(glow.current, { value: 0.9, duration: 0.05 }, "+=0.12")
      .to(glow.current, { value: 0.25, duration: 0.1 })
      .to(glow.current, { value: 1, duration: 0.7, ease: "power2.out" }, "+=0.15");
  };

  useFrame((_, delta) => {
    const samples = drive.samples;
    let sample: DriftSample | null = null;

    if (!finished.current) {
      const index = Math.floor(distance.current / drive.step);
      if (index >= samples.length - 1) {
        finished.current = true;
        lightUp();
        onFinishRef.current();
      } else {
        sample = samples[index];
        // mais devagar derrapando, mais rápido entre as letras
        speed.current = MathUtils.damp(speed.current, sample.pen ? SPEED_MARKING : SPEED_DRIVING, 3, delta);
        distance.current += speed.current * Math.min(delta, 0.05);
        [...tracks.marks, ...tracks.halo].forEach(({ geometry, counts }) => geometry.setDrawRange(0, counts[index]));
      }
    }

    // carro: só o escolhido aparece, e só enquanto anda
    carGroups.current.forEach((group, index) => {
      if (group) group.visible = sample !== null && index === run.car;
    });
    const car = carGroups.current[run.car];
    if (sample && car) {
      const forwardX = Math.cos(sample.heading);
      const forwardZ = -Math.sin(sample.heading);
      car.position.set(sample.x + forwardX * REAR_AXLE, 0, sample.z + forwardZ * REAR_AXLE);
      car.rotation.y = sample.heading;
      pool.current!.position.set(sample.x + forwardX * 6, 0.02, sample.z + forwardZ * 6);
      pool.current!.rotation.y = sample.heading;
    }
    pool.current!.visible = sample !== null;

    emitter.current.active = sample?.pen ?? false;
    if (sample) {
      emitter.current.left.copy(sample.left);
      emitter.current.right.copy(sample.right);
    }

    // letreiro dourado
    glowMaterials.current.forEach((material, index) => {
      if (material) material.opacity = glow.current.value * (index < 2 ? 1 : 0.16);
    });
  });

  return (
    <>
      <color attach="background" args={[BACKGROUND]} />
      <fog attach="fog" args={[BACKGROUND, 40, 75]} />
      <StudioLights />

      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[80, 50]} />
        <meshBasicMaterial map={floorTexture} />
      </mesh>

      {/* marcas pretas de borracha */}
      {tracks.marks.map(({ geometry }, index) => (
        <mesh key={`mark-${index}`} geometry={geometry}>
          <meshBasicMaterial color="#020203" transparent opacity={0.88} depthWrite={false} />
        </mesh>
      ))}

      {/* as mesmas marcas em dourado (miolo forte + brilho largo), apagadas até o carro sair */}
      {[...tracks.marks, ...tracks.halo].map(({ geometry }, index) => (
        <mesh key={`glow-${index}`} geometry={geometry} renderOrder={1}>
          <meshBasicMaterial
            ref={(material) => {
              glowMaterials.current[index] = material;
            }}
            color={GOLD}
            transparent
            opacity={0}
            blending={AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* luz dos faróis no chão, na frente do carro */}
      <group ref={pool} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[9, 5, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={poolTexture} color="#fff3d6" transparent opacity={0.16} blending={AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>

      {cars.map((car, index) => (
        <group
          key={car.id}
          ref={(group) => {
            carGroups.current[index] = group;
          }}
          visible={false}
        >
          <Car car={car} />
          <CarShadow />
        </group>
      ))}

      <Smoke emitter={emitter} />
      <FooterCamera isMobile={isMobile} />
    </>
  );
}

// Câmera alta, vendo o chão de cima e de frente. No desktop o mouse mexe ela de leve.
function FooterCamera({ isMobile }: { isMobile: boolean }) {
  const look = useMemo(() => new Vector3(), []);
  useFrame(({ camera, pointer }) => {
    if (isMobile) {
      camera.position.set(0, 40, 16);
      look.set(0, 0, 1);
    } else {
      camera.position.set(pointer.x * 1.5, 23 + pointer.y * 0.8, 26);
      look.set(0, 0, 0.8);
    }
    camera.lookAt(look);
  });
  return null;
}
