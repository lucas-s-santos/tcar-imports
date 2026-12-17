"use client";

import { useEffect, useMemo, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  MathUtils,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type Group,
  type Mesh,
} from "three";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { useFrame, useLoader } from "@react-three/fiber";
import gsap from "gsap";
import { cars } from "@/lib/cars";
import { LETTERS, LETTER_SIZE, LETTER_X, waveZ, type Wave } from "@/lib/footer";
import { CAR_LENGTH } from "@/components/car/CarModel";
import Car from "@/components/car/Car";
import CarShadow from "@/components/car/CarShadow";
import StudioLights from "@/components/stage/StudioLights";

// Footer: as letras T C A R em 3D, em pé no chão, e um carro que passa
// fazendo curvas e derruba as que estiverem no caminho.
// As letras vêm da mesma fonte do site (Archivo Expanded): o arquivo
// public/fonts/tcar-letters.typeface.json foi gerado a partir dela, só com essas 4 letras.
// Não usamos motor de física: a queda é uma animação (a letra gira em volta
// da borda de baixo, como uma porta tombando, e quica um pouco no chão).

const LETTER_DEPTH = 0.55;
const BACKGROUND = "#07080a";

// Uma rodada: qual carro e o caminho (onda) que ele faz.
export type Run = {
  id: number;
  car: number;
  wave: Wave | null; // null = só levantar as letras
};

// Caminho do carro: pontos da onda (lib/footer.ts) de um lado ao outro da tela.
function buildPath(wave: Wave) {
  const points: Vector3[] = [];
  for (let x = -20; x <= 20; x += 1) points.push(new Vector3(x, 0, waveZ(wave, x)));
  return new CatmullRomCurve3(points);
}

// Faixa pintada no chão atrás do carro (duas listras: dourada e branca).
// É uma tira de triângulos ao longo do caminho; "drawRange" mostra só até onde o carro já passou.
function buildStripe(curve: CatmullRomCurve3, offset: number, width: number) {
  const samples = 300;
  const positions = new Float32Array((samples + 1) * 2 * 3);
  const indices: number[] = [];
  const point = new Vector3();
  const tangent = new Vector3();
  const side = new Vector3();

  for (let i = 0; i <= samples; i++) {
    curve.getPointAt(i / samples, point);
    curve.getTangentAt(i / samples, tangent);
    side.set(-tangent.z, 0, tangent.x).normalize(); // perpendicular ao caminho, no chão
    for (const edge of [offset - width / 2, offset + width / 2]) {
      const vertex = (i * 2 + (edge > offset ? 1 : 0)) * 3;
      positions[vertex] = point.x + side.x * edge;
      positions[vertex + 1] = 0.012;
      positions[vertex + 2] = point.z + side.z * edge;
    }
    if (i < samples) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.setDrawRange(0, 0);
  return { geometry, samples };
}

// ---------- Letras ----------

type LetterState = {
  mesh: Mesh | null;
  base: Vector3; // onde a letra fica em pé (centro da base)
  halfWidth: number;
  fall: { angle: number; slide: number }; // animado pelo GSAP
  direction: Vector3; // para onde ela tomba
  down: boolean;
};

const UP = new Vector3(0, 1, 0);
const pivot = new Vector3();
const offset = new Vector3();
const axis = new Vector3();
const turn = new Quaternion();

// Posiciona a letra tombando: gira em volta da borda de baixo que fica do lado da queda.
function placeLetter(letter: LetterState) {
  const mesh = letter.mesh;
  if (!mesh) return;
  const { direction, fall } = letter;
  const reach = Math.abs(direction.x) * letter.halfWidth + Math.abs(direction.z) * (LETTER_DEPTH / 2);

  pivot.copy(letter.base).addScaledVector(direction, reach + fall.slide);
  axis.crossVectors(UP, direction).normalize();
  turn.setFromAxisAngle(axis, fall.angle);
  offset.copy(direction).multiplyScalar(-reach).applyQuaternion(turn);

  mesh.position.copy(pivot).add(offset);
  mesh.quaternion.copy(turn);
}

type FooterSceneProps = {
  run: Run;
  isMobile: boolean;
  onKnock: (count: number) => void; // quantas letras já caíram nesta rodada
};

export default function FooterScene({ run, isMobile, onKnock }: FooterSceneProps) {
  const font = useLoader(FontLoader, "/fonts/tcar-letters.typeface.json");
  const carGroups = useRef<(Group | null)[]>([]);
  const progress = useRef({ value: 0 });
  const driving = useRef(false);
  const knocked = useRef(0);

  // Geometria de cada letra, com a base centralizada no (0, 0, 0),
  // em pé na posição LETTER_X dela.
  const letters = useMemo(
    () =>
      LETTERS.map((char, index) => {
      const geometry = new TextGeometry(char, {
        font,
        size: LETTER_SIZE,
        depth: LETTER_DEPTH,
        curveSegments: 6,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.025,
        bevelSegments: 2,
      });
        geometry.computeBoundingBox();
        const box = geometry.boundingBox!;
        geometry.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);

        const state: LetterState = {
          mesh: null,
          base: new Vector3(LETTER_X[index], 0, 0),
          halfWidth: (box.max.x - box.min.x) / 2,
          fall: { angle: 0, slide: 0 },
          direction: new Vector3(1, 0, 0),
          down: false,
        };
        return { geometry, state };
      }),
    [font],
  );

  // Frente branca e laterais douradas (TextGeometry tem 2 grupos: faces e laterais).
  const letterMaterials = useMemo(
    () => [
      new MeshStandardMaterial({ color: "#f1efe9", roughness: 0.35, metalness: 0.1 }),
      new MeshStandardMaterial({ color: "#c9a227", roughness: 0.3, metalness: 0.8 }),
    ],
    [],
  );

  const path = useMemo(() => (run.wave ? buildPath(run.wave) : null), [run.wave]);
  const stripes = useMemo(
    () => (path ? [buildStripe(path, -0.2, 0.16), buildStripe(path, 0.2, 0.16)] : []),
    [path],
  );

  // Nova rodada: levanta as letras caídas e, se tiver caminho, o carro sai.
  useEffect(() => {
    const timeline = gsap.timeline();
    knocked.current = 0;
    onKnock(0);
    driving.current = false;
    progress.current.value = 0;

    letters.forEach(({ state }) => {
      if (!state.down) return;
      state.down = false;
      timeline.to(state.fall, { angle: 0, slide: 0, duration: 0.8, ease: "back.out(1.6)" }, 0);
    });

    if (path) {
      timeline.call(() => {
        driving.current = true;
      });
      timeline.to(progress.current, { value: 1, duration: 4.2, ease: "power1.inOut" });
      timeline.call(() => {
        driving.current = false;
      });
    }
    return () => {
      timeline.kill();
    };
  }, [run, path, letters, onKnock]);

  const carPoint = useMemo(() => new Vector3(), []);
  const carTangent = useMemo(() => new Vector3(), []);
  const front = useMemo(() => new Vector3(), []);

  useFrame(() => {
    // 1. Carro: só o escolhido aparece; ele anda pelo caminho virado na direção da curva.
    carGroups.current.forEach((group, index) => {
      if (!group) return;
      group.visible = index === run.car && path !== null && progress.current.value > 0 && progress.current.value < 1;
    });
    const car = carGroups.current[run.car];

    if (path && car) {
      const t = progress.current.value;
      path.getPointAt(t, carPoint);
      path.getTangentAt(t, carTangent);
      car.position.copy(carPoint);
      car.rotation.y = Math.atan2(-carTangent.z, carTangent.x);

      // listras no chão até onde o carro passou
      stripes.forEach(({ geometry, samples }) => geometry.setDrawRange(0, Math.floor(t * samples) * 6));

      // 2. Batida: o bico do carro encostou numa letra em pé? Ela tomba para a frente do carro.
      if (driving.current) {
        front.copy(carPoint).addScaledVector(carTangent, CAR_LENGTH / 2 - 0.4);
        letters.forEach(({ state }) => {
          if (state.down) return;
          const hitFront = front.distanceTo(state.base) < 0.95;
          const hitBody = carPoint.distanceTo(state.base) < 1.1;
          if (!hitFront && !hitBody) return;

          state.down = true;
          // tomba para a frente do carro (com menos "para o fundo", para ler melhor na câmera)
          state.direction.set(carTangent.x, 0, carTangent.z * 0.4).normalize();
          gsap
            .timeline()
            .to(state.fall, { angle: Math.PI / 2, duration: 0.55, ease: "power2.in" })
            .to(state.fall, { angle: Math.PI / 2 - 0.12, duration: 0.12, ease: "power1.out" })
            .to(state.fall, { angle: Math.PI / 2, duration: 0.14, ease: "power1.in" });
          gsap.to(state.fall, { slide: 0.9, duration: 1, ease: "power2.out" });
          knocked.current += 1;
          onKnock(knocked.current);
        });
      }
    }

    // 3. Letras: posição de cada uma de acordo com a queda.
    letters.forEach(({ state }) => placeLetter(state));
  });

  return (
    <>
      <color attach="background" args={[BACKGROUND]} />
      <fog attach="fog" args={[BACKGROUND, 18, 40]} />
      <StudioLights />
      {/* Luz com sombra: só as letras fazem sombra (são 4 peças leves; o carro não entra) */}
      <directionalLight
        position={[-3, 9, 6]}
        intensity={1.4}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-bias={-0.0005}
      />

      {/* chão */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[80, 60]} />
        <meshStandardMaterial color="#0d0e11" roughness={0.7} metalness={0.2} />
      </mesh>
      <ParkingLines />

      {letters.map(({ geometry, state }, index) => (
        <mesh
          key={LETTERS[index]}
          ref={(mesh) => {
            state.mesh = mesh;
          }}
          geometry={geometry}
          material={letterMaterials}
          position={state.base}
          castShadow
        />
      ))}

      {stripes.map(({ geometry }, index) => (
        <mesh key={index} geometry={geometry}>
          <meshBasicMaterial color={index === 0 ? new Color(1.3, 0.95, 0.25) : "#f4f2ec"} toneMapped={false} />
        </mesh>
      ))}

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

      <FooterCamera isMobile={isMobile} />
    </>
  );
}

// Vagas pintadas no chão, na frente das letras (como no estacionamento da loja).
function ParkingLines() {
  return (
    <group position={[0, 0.006, 2.6]}>
      {[-6, -3, 0, 3, 6].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0, 0]}>
          <planeGeometry args={[0.08, 2.4]} />
          <meshBasicMaterial color="#3a3c40" />
        </mesh>
      ))}
    </group>
  );
}

function FooterCamera({ isMobile }: { isMobile: boolean }) {
  const look = useMemo(() => new Vector3(), []);
  useFrame(({ camera, pointer }) => {
    // o mouse mexe a câmera de leve (desktop)
    const sway = isMobile ? 0 : pointer.x * 0.8;
    if (isMobile) {
      camera.position.set(20.6, 8.5, 15.1);
      look.set(2.5, -2.5, 0);
    } else {
      camera.position.set(3 + sway, 6.5, 13.5);
      look.set(0.3, 0.3, 0.5);
    }
    camera.position.y = MathUtils.clamp(camera.position.y, 2, 12);
    camera.lookAt(look);
  });
  return null;
}
