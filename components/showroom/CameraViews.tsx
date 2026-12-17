"use client";

import { useState } from "react";
import gsap from "gsap";
import { CAMERA_VIEWS } from "@/lib/configurator";
import { configView } from "@/lib/stage";

type CameraViewsProps = {
  isMobile: boolean;
};

// Leva o giro para a volta mais próxima do valor atual
// (ex.: de 350° para 10° gira 20°, e não 340° para trás).
function nearestSpin(target: number, current: number) {
  const turn = Math.PI * 2;
  return target + Math.round((current - target) / turn) * turn;
}

// Botões de câmera do configurador (3/4, frente, lado, trás, topo).
// A transição é feita pelo GSAP animando o objeto configView, que a câmera lê a cada frame.
export default function CameraViews({ isMobile }: CameraViewsProps) {
  const [active, setActive] = useState(0);

  function goTo(index: number) {
    const view = CAMERA_VIEWS[index];
    setActive(index);
    gsap.to(configView, {
      spin: nearestSpin(view.spin, configView.spin),
      tilt: view.tilt,
      zoom: 1,
      duration: 1.4,
      ease: "power3.inOut",
    });
  }

  return (
    <div className="pointer-events-auto flex flex-col gap-2">
      <div className="flex gap-1 rounded-full border border-white/10 bg-ink/70 p-1 backdrop-blur-md">
        {CAMERA_VIEWS.map((view, index) => (
          <button
            key={view.label}
            type="button"
            onClick={() => goTo(index)}
            aria-pressed={active === index}
            className={`rounded-full px-3 py-1.5 text-[12px] transition-colors md:px-4 ${
              active === index ? "bg-white text-ink" : "text-white/60 hover:text-white"
            }`}
          >
            {view.label}
          </button>
        ))}
      </div>
      <p className="px-2 text-[11px] text-white/45">
        {isMobile ? "Arraste para girar · pinça para aproximar" : "Arraste para girar · rodinha para aproximar"}
      </p>
    </div>
  );
}
