"use client";

import { useEffect, useMemo, useRef } from "react";
import { MathUtils, Vector3 } from "three";
import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { cars } from "@/lib/cars";
import { BAY_HOLD, FIRST_BAY_BLOCK, TUNNEL_END_Z, bayPoint, configView, stageScroll } from "@/lib/stage";

type CameraRigProps = {
  isMobile: boolean;
  started: boolean; // o loader sumiu: roda a animação de entrada
  spinIndex: number | null; // vaga em que arrastar gira o carro (null = nenhuma)
  configIndex: number | null; // vaga do modo cinema (null = câmera segue a rolagem)
};

type Pose = {
  at: number; // em que ponto da rolagem (em blocos) a câmera chega aqui
  position: Vector3;
  look: Vector3; // para onde a câmera olha
};

const MAX_DRAG_ANGLE = 0.45; // radianos (uns 25 graus para cada lado)

// Hero: o celular fica mais longe para caber os 5 carros.
const HERO_DESKTOP = { position: new Vector3(0, 2.6, 25), look: new Vector3(0, 1.5, 0) };
// No celular a câmera olha mais para baixo: a cena sobe na tela e sobra espaço para o texto.
const HERO_MOBILE = { position: new Vector3(0, 3.6, 34), look: new Vector3(0, -1.5, 0) };
const INTRO_OFFSET = new Vector3(0, 3, 10); // de onde a câmera vem quando o loader some

// Passa por cima do carro do meio (como uma grua) e desce até a entrada do túnel.
const OVER_CAR = { position: new Vector3(0, 3.6, 6), look: new Vector3(0, 2, -20) };
// Túnel: entra pelo arco, passa pelo letreiro e sai no salão olhando as vagas.
const TUNNEL_IN = { position: new Vector3(0, 1.7, -17), look: new Vector3(0, 1.6, -60) };
const TUNNEL_OUT = { position: new Vector3(0, 1.9, TUNNEL_END_Z + 1), look: new Vector3(0, 2.3, -75) };
const TUNNEL_OUT_AT = 1.6;

// Como a câmera enquadra cada vaga (coordenadas locais da vaga, carro no 0,0,0).
// Desktop: o carro fica no meio da tela, entre as informações (esquerda) e o configurador (direita).
// Celular: o carro fica no alto e o configurador embaixo.
type BayView = { position: [number, number, number]; look: [number, number, number] };
const BAY_VIEW_DESKTOP: BayView = { position: [0, 1.7, 9.6], look: [0, 1.15, 0] };
const BAY_VIEW_MOBILE: BayView = { position: [0, 2.6, 14.5], look: [0, -1.4, 0] };

// Configurador: a câmera gira em volta do carro (o carro também gira na plataforma).
const CONFIG_CENTER = new Vector3(0, 0.75, 0);
const CONFIG_DISTANCE = { desktop: 8.4, mobile: 11 };

// Monta o caminho da câmera: túnel, depois cada vaga duas vezes
// (chega e fica parada até o fim do trecho BAY_HOLD). Entre duas vagas,
// a câmera volta para o meio do corredor e já vira para a próxima, como quem anda até ela.
function buildPath(isMobile: boolean): Pose[] {
  const view = isMobile ? BAY_VIEW_MOBILE : BAY_VIEW_DESKTOP;
  const path: Pose[] = [
    { at: 0.45, ...OVER_CAR },
    { at: 1, ...TUNNEL_IN },
    { at: TUNNEL_OUT_AT, ...TUNNEL_OUT },
  ];

  cars.forEach((_, index) => {
    const position = bayPoint(index, view.position);
    const look = bayPoint(index, view.look);
    const arrive = FIRST_BAY_BLOCK + index;
    path.push({ at: arrive, position, look });
    path.push({ at: arrive + BAY_HOLD, position, look });

    if (index < cars.length - 1) {
      const nextCar = bayPoint(index + 1, [0, 1.2, 0]);
      const middleZ = (position.z + nextCar.z) / 2;
      path.push({
        at: arrive + (1 + BAY_HOLD) / 2,
        position: new Vector3(0, 1.9, middleZ + 4),
        look: nextCar,
      });
    }
  });
  return path;
}

const UP = new Vector3(0, 1, 0);

// Vetores reaproveitados a cada frame (evita criar objetos 60x por segundo).
const heroPosition = new Vector3();
const targetPosition = new Vector3();
const targetLook = new Vector3();
const currentLook = new Vector3(0, 1.5, 0);
const local = new Vector3();

// Controla a câmera do cenário inteiro:
// 1. no hero: aproximação inicial, olhar em volta arrastando e seguir o mouse de leve;
// 2. rolando a página: atravessa o túnel e visita as vagas do showroom;
// 3. no configurador: arrastar gira o carro, rodinha/pinça dá zoom.
export default function CameraRig({ isMobile, started, spinIndex, configIndex }: CameraRigProps) {
  const { camera, gl, pointer } = useThree();
  const path = useMemo(() => buildPath(isMobile), [isMobile]);

  const intro = useRef({ value: 1 }); // 1 = longe, 0 = no lugar
  const dragAngle = useRef(0);

  // Os eventos do mouse precisam saber se está no modo cinema ou numa vaga.
  const configuring = useRef(false);
  const spinning = useRef(false);
  useEffect(() => {
    configuring.current = configIndex !== null;
    spinning.current = spinIndex !== null;
  }, [configIndex, spinIndex]);

  // Animação de entrada.
  useEffect(() => {
    if (!started) return;
    gsap.to(intro.current, { value: 0, duration: 2.8, ease: "power3.out" });
  }, [started]);

  // Arrastar (mouse ou dedo), rodinha do mouse e pinça com dois dedos.
  useEffect(() => {
    const canvas = gl.domElement;
    const pointers = new Map<number, { x: number; y: number }>(); // dedos/mouse apertados
    let pinchDistance = 0;

    const zoomBy = (amount: number) => {
      configView.zoom = MathUtils.clamp(configView.zoom + amount, 0.7, 1.25);
    };

    const down = (event: PointerEvent) => {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    };

    const move = (event: PointerEvent) => {
      const last = pointers.get(event.pointerId);
      if (!last) return;
      const dx = event.clientX - last.x;
      const dy = event.clientY - last.y;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (!configuring.current && spinning.current) {
        // Vaga do showroom: arrastar na horizontal gira o carro na plataforma.
        configView.spin += dx * 0.008;
        return;
      }

      if (!configuring.current) {
        // Hero: olhar em volta (só na horizontal).
        dragAngle.current = MathUtils.clamp(dragAngle.current - dx * 0.004, -MAX_DRAG_ANGLE, MAX_DRAG_ANGLE);
        return;
      }

      if (pointers.size === 2) {
        // Pinça: a distância entre os dois dedos vira zoom.
        const [a, b] = [...pointers.values()];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchDistance) zoomBy((pinchDistance - distance) * 0.004);
        pinchDistance = distance;
        return;
      }

      // Configurador: horizontal gira o carro, vertical sobe/desce a câmera.
      configView.spin += dx * 0.008;
      configView.tilt = MathUtils.clamp(configView.tilt + dy * 0.004, 0.02, 1.45);
    };

    const up = (event: PointerEvent) => {
      pointers.delete(event.pointerId);
      pinchDistance = 0;
    };

    const wheel = (event: WheelEvent) => {
      if (!configuring.current) return;
      event.preventDefault();
      zoomBy(event.deltaY * 0.001);
    };

    canvas.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", wheel, { passive: false });
    return () => {
      canvas.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      canvas.removeEventListener("wheel", wheel);
    };
  }, [gl]);

  useFrame((_, delta) => {
    if (configIndex !== null) {
      // Configurador: câmera em volta do carro, em coordenadas da vaga.
      const distance = (isMobile ? CONFIG_DISTANCE.mobile : CONFIG_DISTANCE.desktop) * configView.zoom;
      const tilt = configView.tilt;
      local.set(0, Math.sin(tilt), Math.cos(tilt)).multiplyScalar(distance).add(CONFIG_CENTER);

      // Afasta o carro do painel de opções:
      // no desktop o painel fica à direita, então a câmera olha um pouco para a direita
      // (o carro vai para a esquerda da tela).
      // No celular o painel fica embaixo, então o ponto que a câmera olha desce
      // na direção do "baixo" da tela (o carro sobe). A parte desse desvio que é
      // para frente (z) também move a câmera: assim o alvo nunca passa por baixo
      // dela e a vista de cima não vira de ponta-cabeça.
      if (isMobile) {
        const shift = 0.24 * distance * configView.shift;
        local.z += shift * Math.sin(tilt);
        bayPoint(configIndex, [local.x, local.y, local.z], targetPosition);
        local.copy(CONFIG_CENTER);
        local.y -= shift * Math.cos(tilt);
        local.z += shift * Math.sin(tilt);
      } else {
        bayPoint(configIndex, [local.x, local.y, local.z], targetPosition);
        local.copy(CONFIG_CENTER).setX(0.2 * distance * configView.shift);
      }
      bayPoint(configIndex, [local.x, local.y, local.z], targetLook);
    } else {
      const at = stageScroll.at;

      // 1. Posição do hero: gira em volta do ponto que a câmera olha (arrastar e mouse).
      const hero = isMobile ? HERO_MOBILE : HERO_DESKTOP;
      const angle = dragAngle.current + (isMobile ? 0 : pointer.x * 0.08);
      heroPosition.copy(hero.position).sub(hero.look).applyAxisAngle(UP, angle).add(hero.look);
      if (!isMobile) heroPosition.y += pointer.y * 0.25;
      heroPosition.addScaledVector(INTRO_OFFSET, intro.current.value);

      // 2. Acha o trecho do caminho em que a rolagem está e mistura as duas poses.
      if (at <= path[0].at) {
        const t = MathUtils.smootherstep(at, 0, path[0].at);
        targetPosition.lerpVectors(heroPosition, path[0].position, t);
        targetLook.lerpVectors(hero.look, path[0].look, t);
      } else {
        let next = path.findIndex((pose) => pose.at > at);
        if (next === -1) next = path.length - 1;
        const from = path[Math.max(next - 1, 0)];
        const to = path[next];
        const t = to.at > from.at ? MathUtils.smootherstep(at, from.at, to.at) : 1;
        targetPosition.lerpVectors(from.position, to.position, t);
        targetLook.lerpVectors(from.look, to.look, t);
      }
    }

    // 3. Movimento suave: a câmera "persegue" o alvo.
    const smooth = 1 - Math.exp(-5 * delta);
    camera.position.lerp(targetPosition, smooth);
    currentLook.lerp(targetLook, smooth);
    camera.lookAt(currentLook);
  });

  return null;
}
