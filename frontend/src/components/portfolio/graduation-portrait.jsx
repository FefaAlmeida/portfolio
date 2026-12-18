"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import styles from "./graduation-portrait.module.css";
import {
  clamp,
  paintPortrait,
  portraitFormationScatter,
  portraitSize,
  portraitWave,
  samplePortrait,
} from "./portrait-particles";

const formationThreshold = 0.01;

function pointerPosition(event, button) {
  const bounds = button.getBoundingClientRect();
  return {
    x: clamp((event.clientX - bounds.left) / bounds.width),
    y: clamp((event.clientY - bounds.top) / bounds.height),
  };
}

export default function GraduationPortrait({ locale }) {
  const canvasRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const button = buttonRef.current;
    const context = canvas.getContext("2d");
    if (!context) return;
    const image = new window.Image();
    image.src = "/fernanda-formatura-particulas.webp";
    const depthMap = new window.Image();
    // Depth Anything V2 Small, estimated from the graduation cutout.
    depthMap.src = "/fernanda-formatura-depth.webp";

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const scale = canvas.width / portraitSize;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    let groups;
    let frame = 0;
    let cancelled = false;
    let hasDepth = false;
    let readyToForm = false;
    let formationStart;
    let ripple;
    let previousTime;
    let yaw = 0;
    let pitch = 0;
    let targetYaw = 0;
    let targetPitch = 0;

    function draw(now) {
      frame = 0;
      if (formationStart === null) formationStart = now;
      const scatter =
        formationStart === undefined
          ? initialScatter()
          : portraitFormationScatter(now - formationStart);
      const easing = 1 - Math.exp(-(now - (previousTime ?? now - 16)) / 65);
      yaw += (targetYaw - yaw) * easing;
      pitch += (targetPitch - pitch) * easing;
      const moving =
        Math.abs(targetYaw - yaw) + Math.abs(targetPitch - pitch) > 0.001;
      if (!moving) {
        yaw = targetYaw;
        pitch = targetPitch;
      }

      if (ripple) ripple.start ??= now;
      const wave = ripple && portraitWave(ripple, now);
      if (!wave) ripple = undefined;
      paintPortrait(context, groups, wave, {
        view: yaw || pitch ? { yaw, pitch } : undefined,
        scatter,
      });
      const forming = formationStart !== undefined && scatter > 0;
      previousTime = moving || wave || forming ? now : undefined;
      if (previousTime !== undefined) requestDraw();
    }

    function requestDraw() {
      if (!frame) frame = requestAnimationFrame(draw);
    }

    function initialScatter() {
      return observer && !motion.matches ? 1 : 0;
    }

    function startFormation() {
      if (
        !readyToForm ||
        !groups ||
        motion.matches ||
        formationStart !== undefined
      )
        return;
      // Start the clock on the first painted frame.
      formationStart = null;
      requestDraw();
    }

    function updateMotion() {
      cancelAnimationFrame(frame);
      frame = 0;
      formationStart = undefined;
      previousTime = undefined;
      ripple = undefined;
      yaw = 0;
      pitch = 0;
      targetYaw = 0;
      targetPitch = 0;
      button.disabled = motion.matches || !groups;
      if (groups) {
        paintPortrait(context, groups, undefined, {
          scatter: initialScatter(),
        });
        startFormation();
      }
    }

    function tilt(event) {
      if (button.disabled || !hasDepth || event.pointerType === "touch") return;
      const { x, y } = pointerPosition(event, button);
      const horizontal = x - 0.5;
      const vertical = 0.5 - y;
      targetYaw = Math.abs(horizontal) > 0.004 ? horizontal * 0.52 : 0;
      targetPitch = Math.abs(vertical) > 0.004 ? vertical * 0.38 : 0;
      requestDraw();
    }

    function resetTilt() {
      if (button.disabled) return;
      targetYaw = 0;
      targetPitch = 0;
      requestDraw();
    }

    function activate(event) {
      if (button.disabled) return;

      const { x, y } = event.detail
        ? pointerPosition(event, button)
        : { x: 0.48, y: 0.43 };
      ripple = {
        x: x * portraitSize,
        y: y * portraitSize,
      };

      requestDraw();
    }

    const observer =
      typeof IntersectionObserver === "function"
        ? new IntersectionObserver(
            ([entry]) => {
              readyToForm = entry.intersectionRatio >= formationThreshold;
              if (readyToForm) startFormation();
              else updateMotion();
            },
            { threshold: formationThreshold },
          )
        : null;
    observer?.observe(canvas);

    const decodedDepth = depthMap.decode().then(
      () => depthMap,
      () => undefined,
    );
    Promise.all([image.decode(), decodedDepth])
      .then(([, depth]) => {
        if (cancelled) return;
        hasDepth = Boolean(depth);
        const sampled = samplePortrait(image, {
          spacing: 0.9,
          highlightLift: 1.95,
          depthMap: depth,
        });
        if (!sampled.some((group) => group.length)) return;
        groups = sampled;
        updateMotion();
        canvas.dataset.ready = "";
      })
      .catch(() => {});

    button.addEventListener("click", activate);
    button.addEventListener("pointermove", tilt);
    button.addEventListener("pointerleave", resetTilt);
    button.addEventListener("pointercancel", resetTilt);
    motion.addEventListener("change", updateMotion);
    return () => {
      cancelled = true;
      observer?.disconnect();
      cancelAnimationFrame(frame);
      delete canvas.dataset.ready;
      button.disabled = true;
      button.removeEventListener("click", activate);
      button.removeEventListener("pointermove", tilt);
      button.removeEventListener("pointerleave", resetTilt);
      button.removeEventListener("pointercancel", resetTilt);
      motion.removeEventListener("change", updateMotion);
    };
  }, []);

  return (
    <div
      className={`${styles.portrait} mx-auto mt-8 w-full max-w-80 md:mt-0 md:max-w-none`}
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
      <canvas ref={canvasRef} width={900} height={900} inert />
      <button
        ref={buttonRef}
        className={styles.control}
        type="button"
        aria-label={
          locale === "en-US"
            ? "Animate the graduation portrait particles"
            : "Animar as partículas do retrato de formatura"
        }
        disabled
      />
    </div>
  );
}
