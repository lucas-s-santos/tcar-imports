"use client";

import { Environment, Lightformer } from "@react-three/drei";

// Iluminação do estúdio: "softboxes" virtuais (Environment) que iluminam e refletem
// na pintura de todos os carros. Não baixa nenhum arquivo HDR: as softboxes são
// retângulos de luz, calculados uma vez só (frames={1}).
// As luzes de cima dos carros do hero são falsas (TopLights): luz de verdade é cara,
// porque é calculada pixel por pixel em toda a lataria.
export default function StudioLights() {
  return (
    <>
      <ambientLight intensity={0.15} />

      <Environment resolution={256} frames={1}>
        <Lightformer intensity={3} rotation-x={Math.PI / 2} position={[0, 6, 0]} scale={[14, 3, 1]} />
        <Lightformer intensity={4} rotation-y={Math.PI / 2} position={[-9, 1.6, 2]} scale={[10, 0.5, 1]} />
        <Lightformer intensity={4} rotation-y={-Math.PI / 2} position={[9, 1.6, 2]} scale={[10, 0.5, 1]} />
        <Lightformer intensity={1.2} position={[0, 3, -10]} scale={[10, 3, 1]} />
      </Environment>
    </>
  );
}
