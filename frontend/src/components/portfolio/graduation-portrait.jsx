"use client";

import Image from "next/image";
import ParticleScene from "./particle-scene";
import { samplePortrait } from "./portrait-particles";

async function loadGraduationPoints() {
  const image = new window.Image();
  image.src = "/fernanda-formatura-particulas.webp";
  const depthMap = new window.Image();
  // Depth Anything V2 Small, estimated from the graduation cutout.
  depthMap.src = "/fernanda-formatura-depth.webp";
  const [, depth] = await Promise.all([
    image.decode(),
    depthMap.decode().then(
      () => depthMap,
      () => undefined,
    ),
  ]);
  return {
    groups: samplePortrait(image, {
      spacing: 0.9,
      highlightLift: 1.95,
      depthMap: depth,
    }),
    hasDepth: Boolean(depth),
  };
}

export default function GraduationPortrait({ locale }) {
  const english = locale === "en-US";

  return (
    <ParticleScene
      replayFormation={false}
      className="education-portrait mx-auto"
      loadPoints={loadGraduationPoints}
      label={
        english
          ? "Animate the graduation portrait particles"
          : "Animar as partículas do retrato de formatura"
      }
    >
      <Image
        src="/fernanda-formatura-rosa.webp"
        alt={
          locale === "en-US"
            ? "Particle portrait of Fernanda in graduation robes, holding a SESI and SENAI diploma tube and a bouquet of flowers"
            : "Retrato em partículas de Fernanda de beca, com um canudo do SESI e SENAI e um buquê de flores"
        }
        width={900}
        height={900}
        sizes="(min-width: 1280px) 410px, (min-width: 768px) 36vw, 320px"
        className="h-auto w-full"
      />
    </ParticleScene>
  );
}
