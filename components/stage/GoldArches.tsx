"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BoxGeometry, TorusGeometry, type MeshBasicMaterial } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useCursor } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import gsap from "gsap";
import { ARCH_COUNT, ARCH_SPACING, FIRST_ARCH_Z } from "@/lib/stage";

// Corredor de arcos dourados: começa atrás dos carros do hero e segue
// por todo o showroom. Quando o loader abre, os arcos acendem um por um.

const RADIUS = 2.7; // metade da largura do arco
const LEG = 2.5; // altura das colunas
const THICKNESS = 0.07;
const ARCH_DEPTHS = Array.from({ length: ARCH_COUNT }, (_, index) => FIRST_ARCH_Z - index * ARCH_SPACING);

// Dourado #C9A227 em RGB linear. Multiplicado por um valor acima de 1 (HDR), o bloom faz brilhar.
const GOLD = [0.58, 0.36, 0.02];
const GLOW_ON = 2.4;
const GLOW_HOVER = 4.5;

// As 3 peças do arco (2 colunas + meia-volta) viram uma geometria só:
// assim cada arco é desenhado de uma vez, e não em 3.
function makeArchGeometry() {
  const left = new BoxGeometry(THICKNESS, LEG, THICKNESS).translate(-RADIUS, LEG / 2, 0);
  const right = new BoxGeometry(THICKNESS, LEG, THICKNESS).translate(RADIUS, LEG / 2, 0);
  const top = new TorusGeometry(RADIUS, THICKNESS / 2, 8, 64, Math.PI).translate(0, LEG, 0);
  return mergeGeometries([left, right, top])!;
}

type GoldArchesProps = {
  started: boolean; // a cortina do loader abriu
  onEnter: () => void;
};

export default function GoldArches({ started, onEnter }: GoldArchesProps) {
  const [hovered, setHovered] = useState(false);
  useCursor(hovered);

  const geometry = useMemo(() => makeArchGeometry(), []);

  // Material de cada arco e o brilho atual de cada um.
  const materials = useRef<(MeshBasicMaterial | null)[]>([]);
  const glow = useRef(ARCH_DEPTHS.map(() => ({ value: 0 })));

  // Acende em sequência quando a página termina de carregar; brilha mais no hover.
  useEffect(() => {
    if (!started) return;
    gsap.to(glow.current, {
      value: hovered ? GLOW_HOVER : GLOW_ON,
      duration: hovered ? 0.3 : 0.7,
      stagger: hovered ? 0 : 0.16,
      delay: hovered ? 0 : 0.4,
      ease: "power2.out",
      overwrite: true,
      onUpdate: () => {
        glow.current.forEach(({ value }, arch) => {
          materials.current[arch]?.color.setRGB(GOLD[0] * value, GOLD[1] * value, GOLD[2] * value);
        });
      },
    });
  }, [started, hovered]);

  // Ignora o clique se a pessoa estava arrastando a câmera.
  function handleClick(event: ThreeEvent<MouseEvent>) {
    if (event.delta > 6) return;
    onEnter();
  }

  return (
    <group>
      {ARCH_DEPTHS.map((z, arch) => (
        <mesh key={z} geometry={geometry} position={[0, 0, z]}>
          <meshBasicMaterial
            ref={(material) => {
              materials.current[arch] = material;
            }}
            color="black"
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Área invisível de clique, do tamanho da entrada */}
      <mesh
        position={[0, (LEG + RADIUS) / 2, FIRST_ARCH_Z]}
        onClick={handleClick}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <planeGeometry args={[RADIUS * 2, LEG + RADIUS]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}
