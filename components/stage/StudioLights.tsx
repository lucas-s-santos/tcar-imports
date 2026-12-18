"use client";

import { Environment, Lightformer } from "@react-three/drei";

// Iluminação do estúdio: "softboxes" virtuais (Environment) que iluminam e refletem
// na pintura de todos os carros. Não baixa nenhum arquivo HDR: as softboxes são
// retângulos de luz, calculados uma vez só (frames={1}).
//
// O que deixa um carro com cara de foto de estúdio são os REFLEXOS: faixas de luz
// longas e finas que correm pela lataria e mostram as curvas. Por isso:
// - um teto de faixas finas (como as luzes de um estúdio de carros);
// - faixas em pé dos lados e atrás, que desenham o contorno do carro;
// - um "chão" bem fraco e quente, para a parte de baixo não ficar preta.
// As luzes de cima dos carros do hero são falsas (TopLights): luz de verdade é cara,
// porque é calculada pixel por pixel em toda a lataria.
const CEILING_STRIPS = [-4.5, -2.25, 0, 2.25, 4.5];

export default function StudioLights() {
  return (
    <>
      <ambientLight intensity={0.12} />

      <Environment resolution={512} frames={1}>
        {/* Teto: faixas finas e longas */}
        {CEILING_STRIPS.map((x) => (
          <Lightformer
            key={x}
            form="rect"
            intensity={2.6}
            rotation-x={Math.PI / 2}
            position={[x, 7, 0]}
            scale={[0.35, 18, 1]}
          />
        ))}
        {/* Uma faixa atravessada no teto, para o reflexo cruzar o capô */}
        <Lightformer intensity={1.6} rotation-x={Math.PI / 2} position={[0, 7, 0]} scale={[18, 0.35, 1]} />

        {/* Laterais: faixas em pé que contornam o carro */}
        <Lightformer intensity={4} rotation-y={Math.PI / 2} position={[-10, 2, 0]} scale={[18, 0.6, 1]} />
        <Lightformer intensity={4} rotation-y={-Math.PI / 2} position={[10, 2, 0]} scale={[18, 0.6, 1]} />
        <Lightformer intensity={2.4} rotation-y={Math.PI / 2} position={[-10, 4.5, 0]} scale={[18, 0.25, 1]} />
        <Lightformer intensity={2.4} rotation-y={-Math.PI / 2} position={[10, 4.5, 0]} scale={[18, 0.25, 1]} />

        {/* Frente e fundo: painéis largos e suaves */}
        <Lightformer intensity={1.4} position={[0, 3, -12]} scale={[14, 2.5, 1]} />
        <Lightformer intensity={0.8} rotation-y={Math.PI} position={[0, 3, 12]} scale={[14, 2.5, 1]} />

        {/* Rebote quente do chão */}
        <Lightformer intensity={0.25} color="#ffd9a0" rotation-x={-Math.PI / 2} position={[0, -1, 0]} scale={[30, 30, 1]} />
      </Environment>
    </>
  );
}
