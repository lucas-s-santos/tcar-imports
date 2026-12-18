"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  MathUtils,
  Object3D,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
  type Group,
  type InstancedMesh,
  type Mesh,
  type PerspectiveCamera,
} from "three";
import { Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { cars } from "@/lib/cars";
import { ALL_AT_100, RACE_END, distanceAt, formatSeconds, speedAt } from "@/lib/race";
import { CAR_LENGTH } from "@/components/car/CarModel";
import Car from "@/components/car/Car";
import CarShadow from "@/components/car/CarShadow";
import StudioLights from "@/components/stage/StudioLights";

// Pista da corrida 0 a 100: cinco faixas lado a lado, os carros apontando para +X.
// O tempo da corrida (clock.time) é controlado pela seção (RaceSection);
// aqui cada frame só lê esse tempo e coloca cada carro onde ele deveria estar.

export type RaceClock = { time: number };

const LANE_WIDTH = 3.4;
const ROAD_WIDTH = LANE_WIDTH * cars.length;
const ROAD_START = -20;
const ROAD_LENGTH = 200;
const HALF_CAR = CAR_LENGTH / 2;
const BACKGROUND = "#07080a";

const laneZ = (index: number) => (index - (cars.length - 1) / 2) * LANE_WIDTH;

// Asfalto escuro com as linhas tracejadas entre as faixas, feito num canvas.
// A textura tem 6 m de comprimento e se repete ao longo da pista.
function makeRoadTexture() {
  const width = 128; // eixo X da pista (6 m)
  const height = 512; // largura da pista inteira
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;

  context.fillStyle = "#0c0d10";
  context.fillRect(0, 0, width, height);
  // grãozinho do asfalto
  for (let i = 0; i < 1400; i++) {
    context.fillStyle = `rgba(255,255,255,${Math.random() * 0.035})`;
    context.fillRect(Math.random() * width, Math.random() * height, 1.5, 1.5);
  }
  // linhas entre as faixas: traço de 3 m, espaço de 3 m
  context.fillStyle = "rgba(235,235,230,0.55)";
  for (let lane = 1; lane < cars.length; lane++) {
    const y = (lane / cars.length) * height;
    context.fillRect(0, y - 1.5, width / 2, 3);
  }
  // bordas da pista: linha contínua dourada
  context.fillStyle = "#c9a227";
  context.fillRect(0, 0, width, 4);
  context.fillRect(0, height - 4, width, 4);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.repeat.set(ROAD_LENGTH / 6, 1);
  texture.anisotropy = 8;
  return texture;
}

// Rastro de luz atrás do carro: transparente na largada e forte perto do carro.
function makeTrailTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 8;
  const context = canvas.getContext("2d")!;
  const gradient = context.createLinearGradient(0, 0, 256, 0);
  gradient.addColorStop(0, "rgba(255,255,255,0)");
  gradient.addColorStop(0.85, "rgba(255,255,255,0.7)");
  gradient.addColorStop(1, "rgba(255,255,255,1)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 8);
  return new CanvasTexture(canvas);
}

function Road() {
  const texture = useMemo(() => makeRoadTexture(), []);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[ROAD_START + ROAD_LENGTH / 2, 0, 0]}>
        <planeGeometry args={[ROAD_LENGTH, ROAD_WIDTH]} />
        <meshStandardMaterial map={texture} roughness={0.85} metalness={0.1} />
      </mesh>
      {/* chão fora da pista */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[ROAD_START + ROAD_LENGTH / 2, -0.01, 0]}>
        <planeGeometry args={[ROAD_LENGTH, 120]} />
        <meshBasicMaterial color="#050607" />
      </mesh>
      {/* linha de largada, na frente dos para-choques */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[HALF_CAR + 0.4, 0.005, 0]}>
        <planeGeometry args={[0.35, ROAD_WIDTH]} />
        <meshBasicMaterial color="#f2f2f0" />
      </mesh>
    </>
  );
}

// Postes de luz dourados do lado de lá da pista. Um único desenho (InstancedMesh)
// para todos: com a câmera andando junto dos carros, eles dão a sensação de velocidade.
// Do lado da câmera não tem poste: ele passaria na frente dos carros.
const POST_SPACING = 5;
const POST_COUNT = Math.floor(ROAD_LENGTH / POST_SPACING);

function Posts() {
  const posts = useRef<InstancedMesh>(null);

  // Posiciona os postes uma vez, quando a malha é criada.
  useLayoutEffect(() => {
    const mesh = posts.current!;
    const dummy = new Object3D();
    for (let i = 0; i < POST_COUNT; i++) {
      dummy.position.set(ROAD_START + i * POST_SPACING, 0.45, -(ROAD_WIDTH / 2 + 1.2));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <instancedMesh ref={posts} args={[undefined, undefined, POST_COUNT]}>
      <boxGeometry args={[0.1, 0.9, 0.1]} />
      <meshBasicMaterial color={new Color(1.6, 1.05, 0.25)} toneMapped={false} />
    </instancedMesh>
  );
}

type RacerProps = {
  index: number;
  clock: RaceClock;
};

// Inclinação da carroceria (radianos): a frente sobe na arrancada e mergulha na freada.
const LAUNCH_PITCH = 0.035;
const BRAKE_PITCH = -0.028;
const REAR_AXLE = 1.4; // distância do meio do carro até o eixo de trás

// Um carro na sua faixa, com o rastro de luz e o tempo escrito no chão
// no ponto exato em que ele chegou a 100 km/h.
function Racer({ index, clock }: RacerProps) {
  const car = cars[index];
  const group = useRef<Group>(null);
  const body = useRef<Group>(null);
  const trail = useRef<Mesh>(null);
  const label = useRef<Group>(null);
  const trailTexture = useMemo(() => makeTrailTexture(), []);
  // Retângulo de 1 m que começa no x = 0: esticar no X (scale.x) aumenta o rastro para a frente.
  const trailGeometry = useMemo(() => new PlaneGeometry(1, 1.5).translate(0.5, 0, 0), []);
  const trailColor = useMemo(() => new Color(car.wallColor).multiplyScalar(1.6), [car.wallColor]);
  const markX = distanceAt(car.zeroToHundred, car.zeroToHundred) + HALF_CAR;

  useFrame((_, delta) => {
    const time = clock.time;
    const distance = distanceAt(time, car.zeroToHundred);
    group.current!.position.x = distance;
    trail.current!.scale.x = Math.max(distance, 0.001);
    trail.current!.visible = distance > 0.05;

    // O tempo aparece no chão quando o carro passa pela marca dos 100 km/h.
    const show = MathUtils.clamp((clock.time - car.zeroToHundred) * 3, 0, 1);
    label.current!.visible = show > 0;
    label.current!.scale.setScalar(0.6 + 0.4 * show);

    // Acelerando: frente para cima. Freando: frente para baixo. Parado: reto.
    let pitch = 0;
    if (time > 0 && time < car.zeroToHundred) pitch = LAUNCH_PITCH;
    else if (time > ALL_AT_100 && time < RACE_END) pitch = BRAKE_PITCH;
    body.current!.rotation.z = MathUtils.damp(body.current!.rotation.z, pitch, 7, delta);
  });

  return (
    <group position={[0, 0, laneZ(index)]}>
      <group ref={group}>
        {/* o giro da inclinação acontece em volta do eixo de trás, como num carro de verdade */}
        <group ref={body} position={[-REAR_AXLE, 0, 0]}>
          <Car car={car} position={[REAR_AXLE, 0, 0]} />
        </group>
        <CarShadow />
      </group>

      {/* rastro: começa na traseira do carro parado e vai até a traseira atual */}
      <mesh ref={trail} geometry={trailGeometry} rotation={[-Math.PI / 2, 0, 0]} position={[-HALF_CAR, 0.02, 0]}>
        <meshBasicMaterial
          map={trailTexture}
          color={trailColor}
          transparent
          opacity={0.55}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* marca dos 100 km/h: linha atravessando a faixa + o tempo */}
      <group ref={label} position={[markX, 0.03, 0]} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.12, LANE_WIDTH * 0.9]} />
          <meshBasicMaterial color={trailColor} toneMapped={false} />
        </mesh>
        <Text
          font="/fonts/archivo-expanded-800.woff"
          fontSize={1.2}
          rotation={[-Math.PI / 2, 0, 0.6]}
          position={[0.75, 0, 0]}
          anchorX="center"
          anchorY="bottom"
          color="#f2f2f0"
        >
          {formatSeconds(car.zeroToHundred)}s
        </Text>
      </group>
    </group>
  );
}

const lookTarget = new Vector3();
const SHAKE_TIME = 0.7; // segundos de tremida depois da largada
const SPEED_ZOOM = 7; // quantos graus a lente abre com o pelotão a 100 km/h

// Velocidade média do pelotão de 0 a 1 (1 = todos a 100 km/h), contando a freada.
function packSpeed(time: number) {
  if (time > ALL_AT_100) return Math.max(0, 1 - (time - ALL_AT_100) / (RACE_END - ALL_AT_100));
  return cars.reduce((sum, car) => sum + speedAt(time, car.zeroToHundred), 0) / cars.length / 100;
}

// A câmera anda junto com o meio do pelotão, à frente e de lado,
// vendo os carros de frente (3/4) e os rastros atrás deles.
// Na largada ela treme um pouco e, quanto mais rápido, mais a lente abre:
// é isso que dá a sensação de "tranco" e de velocidade.
function FollowCamera({ clock, isMobile }: { clock: RaceClock; isMobile: boolean }) {
  const packX = useRef(0);
  const baseFov = useRef<number | null>(null);

  useFrame(({ camera }, delta) => {
    const time = clock.time;
    const average = cars.reduce((sum, car) => sum + distanceAt(time, car.zeroToHundred), 0) / cars.length;
    // suaviza um pouco, para a câmera "acompanhar" em vez de grudar
    packX.current = MathUtils.damp(packX.current, average, 4, delta);
    const x = packX.current;

    if (isMobile) {
      camera.position.set(x + 17, 30, 19);
      lookTarget.set(x + 3.5, 0, 4);
    } else {
      camera.position.set(x + 18, 8.5, 21);
      lookTarget.set(x + 1, 0, -2.5);
    }

    // tremida da largada: forte no começo, some em 0,7 s
    if (time > 0 && time < SHAKE_TIME) {
      const strength = 0.12 * (1 - time / SHAKE_TIME);
      camera.position.x += Math.sin(time * 90) * strength;
      camera.position.y += Math.sin(time * 71 + 1) * strength;
    }
    camera.lookAt(lookTarget);

    // lente abrindo com a velocidade
    const lens = camera as PerspectiveCamera;
    baseFov.current ??= lens.fov;
    const fov = MathUtils.damp(lens.fov, baseFov.current + SPEED_ZOOM * packSpeed(time), 3, delta);
    if (Math.abs(fov - lens.fov) > 0.01) {
      lens.fov = fov;
      lens.updateProjectionMatrix();
    }
  });

  return null;
}

type RaceSceneProps = {
  clock: RaceClock;
  isMobile: boolean;
};

export default function RaceScene({ clock, isMobile }: RaceSceneProps) {
  return (
    <>
      <color attach="background" args={[BACKGROUND]} />
      <fog attach="fog" args={[BACKGROUND, 22, 62]} />
      <StudioLights />
      <Road />
      <Posts />
      {cars.map((car, index) => (
        <Racer key={car.id} index={index} clock={clock} />
      ))}
      <FollowCamera clock={clock} isMobile={isMobile} />
    </>
  );
}
