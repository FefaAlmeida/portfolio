"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  clamp,
  paintPortrait,
  particleFrameInterval,
  portraitFormationScatter,
  portraitSize,
  portraitWave,
  samplePortrait,
  smoothstep,
} from "@/components/portfolio/portrait-particles";
import TypewrittenText, {
  storyRevealTiming,
} from "@/components/portfolio/typewritten-text";
import { whenNearViewport } from "@/lib/near-viewport";
import styles from "./intro.module.css";

function gestureAt(time, begin, lift, release, end) {
  return (
    smoothstep((time - begin) / (lift - begin)) *
    smoothstep((end - time) / (end - release))
  );
}

function transitionTiming(text) {
  const { duration, letterInterval } = storyRevealTiming(text);
  const keyword = text.match(/\b(?:technology|tecnologia)\b/i);
  const pause = keyword
    ? Array.from(text.slice(0, keyword.index + keyword[0].length)).length *
      letterInterval
    : duration / 2;
  return { letterInterval, pause, end: pause + 260 };
}

const introEmphasis = {
  "pt-BR":
    /(voluntariado|por que|transformar a vida|facilitar a vida|o que posso fazer|se encaixam)/i,
  "en-US":
    /(volunteer work|why|change people’s lives|lives easier|what can I do|fit together)/i,
};

export default function ExperienceIntro({ id, text, locale }) {
  const sceneRef = useRef(null);
  const canvasRef = useRef(null);
  const buttonRef = useRef(null);
  const [playing, setPlaying] = useState();
  const timing = useMemo(() => transitionTiming(text), [text]);

  useEffect(() => {
    const scene = sceneRef.current;
    const canvas = canvasRef.current;
    const button = buttonRef.current;
    if (typeof IntersectionObserver !== "function") return;
    const revealThreshold = 0.25;
    const context = canvas.getContext("2d");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const image = new Image();
    let groups;
    let visible = false;
    let readyToPlay = false;
    let active = true;
    let frame = 0;
    let settled = false;
    let lastPaint;
    let start;
    let ripple;

    function draw(now) {
      frame = 0;
      if (
        document.documentElement.hasAttribute("data-portfolio-scrolling") ||
        (lastPaint !== undefined && now - lastPaint < particleFrameInterval)
      ) {
        frame = requestAnimationFrame(draw);
        return;
      }
      lastPaint = now;
      const elapsed = start === undefined ? 0 : now - start;
      if (ripple) ripple.start ??= now;
      const wave = ripple && portraitWave(ripple, now);
      if (!wave) ripple = undefined;
      const { pause, end } = timing;
      const angle =
        -0.048 * gestureAt(elapsed, 15, pause + 38, pause + 80, end);
      const scatter = portraitFormationScatter(elapsed * 2);
      paintPortrait(context, groups, wave, { angle, scatter });
      settled = elapsed >= end && scatter === 0;
      canvas.toggleAttribute("data-portrait-settled", settled && !wave);
      updatePortrait();
    }

    function updatePortrait() {
      if (!visible) return;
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
      canvas.style.setProperty("--portrait-yaw", `${(x - 0.5) * 22}deg`);
      canvas.style.setProperty("--portrait-pitch", `${(0.5 - y) * 16}deg`);
    }

    function resetTilt() {
      canvas.style.removeProperty("--portrait-yaw");
      canvas.style.removeProperty("--portrait-pitch");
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
      lastPaint = undefined;
      start = undefined;
      settled = false;
      canvas.removeAttribute("data-portrait-settled");
      ripple = undefined;
      resetTilt();
    }

    function changeMotion() {
      resetPlayback();
      button.disabled = motion.matches || !groups;
      setPlaying(motion.matches ? undefined : false);
      updatePortrait();
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        visible = entry.isIntersecting;
        readyToPlay =
          visible &&
          (entry.intersectionRatio >= revealThreshold ||
            entry.boundingClientRect.height * revealThreshold >
              entry.rootBounds?.height);
        if (!visible) {
          resetPlayback();
          if (!motion.matches) setPlaying(false);
          context?.clearRect(0, 0, portraitSize, portraitSize);
          return;
        }
        updatePortrait();
      },
      { threshold: [0, revealThreshold] },
    );
    observer.observe(scene);
    button.addEventListener("pointermove", move);
    button.addEventListener("pointerleave", resetTilt);
    button.addEventListener("pointercancel", resetTilt);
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
            button.disabled = motion.matches || !groups;
            updatePortrait();
          });
      });

    return () => {
      active = false;
      stopPreparing?.();
      observer.disconnect();
      button.removeEventListener("pointermove", move);
      button.removeEventListener("pointerleave", resetTilt);
      button.removeEventListener("pointercancel", resetTilt);
      button.removeEventListener("click", activate);
      motion.removeEventListener("change", changeMotion);
      resetPlayback();
      context?.resetTransform();
    };
  }, [timing]);

  return (
    <div className={styles.scene} ref={sceneRef}>
      <TypewrittenText
        as="h2"
        id={id}
        className={`experience-intro ${styles.copy}`}
        text={text}
        emphasis={introEmphasis[locale]}
        letterInterval={timing.letterInterval}
        playing={playing}
      />
      <div className={styles.portrait}>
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
