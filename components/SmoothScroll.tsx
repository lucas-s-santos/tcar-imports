"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "lenis/dist/lenis.css";
import { setLenis } from "@/lib/scroll";

gsap.registerPlugin(ScrollTrigger);

// Liga o Lenis (rolagem suave) ao relógio do GSAP,
// para as animações de scroll das próximas seções ficarem sincronizadas.
export default function SmoothScroll() {
  useEffect(() => {
    const lenis = new Lenis({ anchors: true });
    setLenis(lenis);

    lenis.on("scroll", ScrollTrigger.update);

    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      setLenis(null);
    };
  }, []);

  return null;
}
