"use client";

import { useEffect, useRef } from "react";
import { whenNearViewport } from "@/lib/near-viewport";
import styles from "./graduation-portrait.module.css";
import {
  canStartParticleIntro,
  clamp,
  paintPortrait,
  particleIntroThreshold,
  portraitFormationScatter,
  portraitSize,
  portraitWave,
} from "./portrait-particles";

const formationThreshold = 0.35;

function pointerPosition(event, button) {
  const bounds = button.getBoundingClientRect();
  return {
    x: clamp((event.clientX - bounds.left) / bounds.width),
    y: clamp((event.clientY - bounds.top) / bounds.height),
  };
}

export default function ParticleScene({
  loadPoints,
  label,
  className,
  height = portraitSize,
  tiltStrength = 1,
  sceneRef,
  onFormationChange,
  children,
}) {
  const canvasRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const button = buttonRef.current;
    const context = canvas.getContext("2d");
    if (!context) {
      onFormationChange?.(undefined);
      return;
    }
    const scene = sceneRef?.current ?? canvas;
    const scrollport = sceneRef && scene.closest(".project-dialog-scroll");
    const scrollTarget = scrollport ?? window;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const scale = canvas.width / portraitSize;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    let groups;
    let pointsReady = false;
    let hasDepth = false;
    let frame = 0;
    let cancelled = false;
    let readyToForm = typeof IntersectionObserver !== "function";
    let visible = !sceneRef || readyToForm;
    let formationStart;
    let ripple;
    let previousTime;
    let yaw = 0;
    let pitch = 0;
    let targetYaw = 0;
    let targetPitch = 0;

    function scenePassed() {
      const top = scrollport
        ? scrollport.getBoundingClientRect().top + scrollport.clientTop
        : 0;
      return scene.getBoundingClientRect().bottom <= top;
    }

    function revealPastScene() {
      if (formationStart === undefined && scenePassed()) {
        onFormationChange?.(undefined);
      }
    }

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
        height,
      });
      const forming = formationStart !== undefined && scatter > 0;
      previousTime = moving || wave || forming ? now : undefined;
      if (previousTime !== undefined) requestDraw();
    }

    function requestDraw() {
      if (!frame) frame = requestAnimationFrame(draw);
    }

    function initialScatter() {
      return motion.matches ? 0 : 1;
    }

    function startFormation() {
      if (
        !readyToForm ||
        (!groups && (!sceneRef || !pointsReady)) ||
        motion.matches ||
        formationStart !== undefined
      )
        return;
      // Start the clock on the first painted frame.
      formationStart = null;
      onFormationChange?.(true);
      if (groups) requestDraw();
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
      onFormationChange?.(motion.matches || scenePassed() ? undefined : false);
      if (!visible) {
        context.clearRect(0, 0, portraitSize, height);
        return;
      }
      if (groups) {
        paintPortrait(context, groups, undefined, {
          scatter: initialScatter(),
          height,
        });
      }
      startFormation();
    }

    if (sceneRef && !readyToForm) updateMotion();

    function tilt(event) {
      if (button.disabled || !hasDepth || event.pointerType === "touch") return;
      const { x, y } = pointerPosition(event, button);
      const horizontal = x - 0.5;
      const vertical = 0.5 - y;
      targetYaw =
        Math.abs(horizontal) > 0.004 ? horizontal * 0.52 * tiltStrength : 0;
      targetPitch =
        Math.abs(vertical) > 0.004 ? vertical * 0.38 * tiltStrength : 0;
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
        y: y * height,
      };

      requestDraw();
    }

    const observer = readyToForm
      ? null
      : new IntersectionObserver(
          ([entry]) => {
            if (sceneRef) {
              const wasVisible = visible;
              visible = entry.isIntersecting;
              readyToForm = canStartParticleIntro(entry);
              if (!visible && scenePassed()) revealPastScene();
              else if (
                !visible ||
                (!wasVisible && formationStart === undefined)
              ) {
                updateMotion();
              } else {
                startFormation();
              }
            } else if (entry.intersectionRatio >= formationThreshold) {
              readyToForm = true;
              startFormation();
            } else if (!entry.isIntersecting) {
              readyToForm = false;
              updateMotion();
            }
          },
          {
            root: scrollport,
            threshold: [
              0,
              sceneRef ? particleIntroThreshold : formationThreshold,
            ],
          },
        );
    observer?.observe(scene);
    if (onFormationChange) {
      scrollTarget.addEventListener("scroll", revealPastScene, {
        passive: true,
      });
    }

    const stopPreparing = whenNearViewport(scene, () => {
      Promise.resolve()
        .then(loadPoints)
        .then(({ groups: sampled, hasDepth: depth }) => {
          if (cancelled) return;
          if (!sampled.some((group) => group.length)) return;
          groups = sampled;
          hasDepth = depth;
        })
        .catch(() => {})
        .finally(() => {
          if (cancelled) return;
          pointsReady = true;
          updateMotion();
          if (groups) canvas.dataset.ready = "";
        });
    });

    button.addEventListener("click", activate);
    button.addEventListener("pointermove", tilt);
    button.addEventListener("pointerleave", resetTilt);
    button.addEventListener("pointercancel", resetTilt);
    motion.addEventListener("change", updateMotion);
    return () => {
      cancelled = true;
      stopPreparing?.();
      observer?.disconnect();
      scrollTarget.removeEventListener("scroll", revealPastScene);
      cancelAnimationFrame(frame);
      delete canvas.dataset.ready;
      button.disabled = true;
      button.removeEventListener("click", activate);
      button.removeEventListener("pointermove", tilt);
      button.removeEventListener("pointerleave", resetTilt);
      button.removeEventListener("pointercancel", resetTilt);
      motion.removeEventListener("change", updateMotion);
    };
  }, [height, loadPoints, onFormationChange, sceneRef, tiltStrength]);

  return (
    <div className={`${styles.portrait} ${className}`}>
      {children}
      <canvas
        ref={canvasRef}
        width={900}
        height={Math.round((900 * height) / portraitSize)}
        className={children ? undefined : styles.standalone}
        inert
      />
      <button
        ref={buttonRef}
        className={styles.control}
        type="button"
        aria-label={label}
        disabled
      />
    </div>
  );
}
