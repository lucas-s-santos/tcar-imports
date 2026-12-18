"use client";

import { useCallback, useState } from "react";
import Cursor from "./Cursor";
import Header from "./Header";
import SideIndex from "./SideIndex";
import Loader from "./Loader";
import SmoothScroll from "./SmoothScroll";
import Experience from "./Experience";
import RaceSection from "./race/RaceSection";
import SpeedSection from "./speed/SpeedSection";
import CollectionSection from "./collection/CollectionSection";
import TestDriveSection from "./testdrive/TestDriveSection";
import FooterSection from "./footer/FooterSection";

// Página inteira. Guarda os estados que o loader, o header e o hero dividem:
// - progress: quanto dos modelos 3D já baixou (0 a 1);
// - sceneReady: a cena 3D está pronta para aparecer;
// - started: a cortina do loader começou a abrir e o hero pode animar;
// - loaderDone: o logo do loader pousou no header.
export default function Home() {
  const [progress, setProgress] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);
  const [started, setStarted] = useState(false);
  const [loaderDone, setLoaderDone] = useState(false);

  const handleSceneReady = useCallback(() => setSceneReady(true), []);
  const handleReveal = useCallback(() => setStarted(true), []);
  const handleLoaderDone = useCallback(() => setLoaderDone(true), []);

  return (
    <>
      <SmoothScroll />
      <Cursor />
      <Loader
        progress={progress}
        ready={sceneReady}
        onReveal={handleReveal}
        onDone={handleLoaderDone}
      />
      <Header showLogo={loaderDone} />
      <SideIndex visible={loaderDone} />

      <main>
        {/* Hero + showroom + configurador: o mesmo cenário 3D, a rolagem move a câmera */}
        <Experience started={started} onProgress={setProgress} onSceneReady={handleSceneReady} />

        {/* 5. Corrida de 0 a 100 */}
        <RaceSection />

        {/* 6. Velocímetro: os carros caem com a rolagem e cravam a velocidade máxima */}
        <SpeedSection />

        {/* 7. A coleção vista de cima */}
        <CollectionSection />

        {/* 8. Test drive VIP */}
        <TestDriveSection />
      </main>

      {/* 9. Footer com as letras 3D */}
      <FooterSection />
    </>
  );
}
