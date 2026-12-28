"use client";

import { useEffect, useRef, useState } from "react";
import layout from "@/components/portfolio/particle-intro.module.css";
import {
  canStartParticleIntro,
  clamp,
  paintPortrait,
  particleIntroThreshold,
  portraitFormationScatter,
  portraitSize,
  portraitWave,
  samplePortrait,
} from "@/components/portfolio/portrait-particles";
import TypewrittenText from "@/components/portfolio/typewritten-text";
import { whenNearViewport } from "@/lib/near-viewport";
import styles from "./intro.module.css";

export default function ExperienceIntro({
  id,
  text,
  emphasis,
  locale,
  onCompletionChange,
}) {
  const sceneRef = useRef(null);
  const canvasRef = useRef(null);
  const buttonRef = useRef(null);
  const [playing, setPlaying] = useState();

  useEffect(() => {
    const scene = sceneRef.current;
    const canvas = canvasRef.current;
    const button = buttonRef.current;
    if (typeof IntersectionObserver !== "function") {
      onCompletionChange(true);
      return;
    }
    const context = canvas.getContext("2d");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const scrollport = scene.closest(".project-dialog-scroll");
    const scrollTarget = scrollport ?? window;
    const image = new Image();
    let groups;
    let visible = false;
    let readyToPlay = false;
    let portraitReady = !context;
    let active = true;
    let frame = 0;
    let settled = false;
    let start;
    let ripple;

    function draw(now) {
      frame = 0;
      const elapsed = start === undefined ? 0 : now - start;
      if (ripple) ripple.start ??= now;
      const wave = ripple && portraitWave(ripple, now);
      if (!wave) ripple = undefined;
      const scatter = portraitFormationScatter(elapsed);
      paintPortrait(context, groups, wave, { scatter });
      settled = scatter === 0;
      updatePortrait();
    }

    function updatePortrait() {
      if (!portraitReady || !visible) return;
      if (readyToPlay && start === undefined && !motion.matches) {
        start = performance.now();
        setPlaying(true);
      }
      if (!groups || frame) return;
      if (ripple || (start !== undefined && !settled)) {
        frame = requestAnimationFrame(draw);
      } else if (start === undefined) {
        paintPortrait(context, groups, undefined, {
          scatter: motion.matches ? 0 : 1,
        });
      }
    }

    function pointerPosition(event) {
      const bounds = button.getBoundingClientRect();
      return {
        x: clamp((event.clientX - bounds.left) / bounds.width),
        y: clamp((event.clientY - bounds.top) / bounds.height),
      };
    }

    function move(event) {
      if (button.disabled || event.pointerType === "touch") return;
      const { x, y } = pointerPosition(event);
      canvas.style.setProperty("--portrait-x", `${(x - 0.5) * 10}px`);
      canvas.style.setProperty("--portrait-y", `${(y - 0.5) * 8}px`);
    }

    function resetPosition() {
      canvas.style.removeProperty("--portrait-x");
      canvas.style.removeProperty("--portrait-y");
    }

    function activate(event) {
      if (button.disabled) return;
      const { x, y } = event.detail
        ? pointerPosition(event)
        : { x: 0.48, y: 0.43 };
      ripple = {
        x: x * portraitSize,
        y: y * portraitSize,
      };
      updatePortrait();
    }

    function resetPlayback() {
      cancelAnimationFrame(frame);
      frame = 0;
      start = undefined;
      settled = false;
      ripple = undefined;
      resetPosition();
    }

    function revealPastIntro() {
      if (start !== undefined) return;
      const top = scrollport
        ? scrollport.getBoundingClientRect().top + scrollport.clientTop
        : 0;
      if (scene.getBoundingClientRect().bottom <= top) {
        setPlaying(undefined);
        onCompletionChange(true);
      }
    }

    function changeMotion() {
      resetPlayback();
      button.disabled = motion.matches || !groups;
      setPlaying(motion.matches ? undefined : false);
      onCompletionChange(motion.matches);
      updatePortrait();
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        readyToPlay = canStartParticleIntro(entry);
        if (!visible) {
          if (entry.boundingClientRect.bottom <= (entry.rootBounds?.top ?? 0)) {
            revealPastIntro();
            return;
          }
          resetPlayback();
          if (!motion.matches) {
            setPlaying(false);
            onCompletionChange(false);
          }
          context?.clearRect(0, 0, portraitSize, portraitSize);
          return;
        }
        updatePortrait();
      },
      {
        root: scrollport,
        threshold: [0, particleIntroThreshold],
      },
    );
    observer.observe(scene);
    scrollTarget.addEventListener("scroll", revealPastIntro, { passive: true });
    button.addEventListener("pointermove", move);
    button.addEventListener("pointerleave", resetPosition);
    button.addEventListener("pointercancel", resetPosition);
    button.addEventListener("click", activate);
    motion.addEventListener("change", changeMotion);
    changeMotion();

    const stopPreparing =
      context &&
      whenNearViewport(scene, () => {
        context.scale(
          canvas.width / portraitSize,
          canvas.height / portraitSize,
        );
        image.src = "/fernanda-experience-portrait-v3.webp";
        image
          .decode()
          .then(() => {
            if (active) groups = samplePortrait(image);
          })
          .catch(() => {})
          .finally(() => {
            if (!active) return;
            portraitReady = true;
            button.disabled = motion.matches || !groups;
            updatePortrait();
          });
      });

    return () => {
      active = false;
      stopPreparing?.();
      observer.disconnect();
      scrollTarget.removeEventListener("scroll", revealPastIntro);
      button.removeEventListener("pointermove", move);
      button.removeEventListener("pointerleave", resetPosition);
      button.removeEventListener("pointercancel", resetPosition);
      button.removeEventListener("click", activate);
      motion.removeEventListener("change", changeMotion);
      resetPlayback();
      context?.resetTransform();
    };
  }, [text, onCompletionChange]);

  return (
    <div className={layout.scene} ref={sceneRef}>
      <TypewrittenText
        as="h2"
        id={id}
        className={`experience-intro ${layout.copy}`}
        text={text}
        emphasis={emphasis}
        playing={playing}
        onTypingComplete={() => onCompletionChange(true)}
      />
      <div className={`${styles.portrait} ${layout.visual}`}>
        <canvas ref={canvasRef} width={540} height={540} inert />
        <button
          ref={buttonRef}
          className={styles.control}
          type="button"
          aria-label={
            locale === "en-US"
              ? "Animate the particle portrait"
              : "Animar retrato em partículas"
          }
          disabled
        />
      </div>
    </div>
  );
}
