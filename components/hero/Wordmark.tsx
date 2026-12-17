"use client";

import { useEffect, useRef } from "react";
import type { Group } from "three";
import { MathUtils } from "three";
import { Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import gsap from "gsap";
import { stageScroll } from "@/lib/stage";

type WordmarkProps = {
  started: boolean; // a cortina do loader abriu: o letreiro desce
};

const FINAL_Y = 2.4; // altura final, dentro do arco
const HIDDEN_Y = 12; // começa lá em cima, fora da tela

// Letreiro "TCAR" no fundo do corredor de arcos. Ele também aparece refletido no chão.
// Desce quando a página termina de carregar e sobe quando a pessoa rola para
// dentro do showroom, para a câmera passar.
export default function Wordmark({ started }: WordmarkProps) {
  const group = useRef<Group>(null);
  const drop = useRef({ value: 1 }); // 1 = lá em cima, 0 = no lugar

  useEffect(() => {
    if (!started) return;
    gsap.to(drop.current, { value: 0, duration: 2.2, ease: "expo.out", delay: 0.3 });
  }, [started]);

  useFrame(() => {
    // Sobe nos primeiros 60% da rolagem do hero.
    const rise = MathUtils.smoothstep(stageScroll.at, 0, 0.6);
    const hidden = Math.max(drop.current.value, rise);
    group.current!.position.y = MathUtils.lerp(FINAL_Y, HIDDEN_Y, hidden);
  });

  return (
    <group ref={group} position={[0, HIDDEN_Y, -15.5]}>
      <Text
        font="/fonts/archivo-expanded-800.woff"
        characters="TCAR"
        fontSize={1.25}
        letterSpacing={-0.02}
        anchorX="center"
        anchorY="middle"
      >
        TCAR
        {/* fog=false: a névoa não apaga o letreiro, mesmo lá no fundo */}
        <meshBasicMaterial color={[1.6, 1.55, 1.45]} toneMapped={false} fog={false} />
      </Text>
    </group>
  );
}
