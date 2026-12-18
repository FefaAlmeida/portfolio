"use client";

import { useEffect, useRef } from "react";
import AnimatedTitleLetters from "@/components/portfolio/animated-title-letters";

export default function HeroName({ name }) {
  const headingRef = useRef(null);

  useEffect(() => {
    const heading = headingRef.current;
    const root = document.documentElement;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const animations = [];

    function cancelAnimations() {
      for (const animation of animations) animation.cancel();
    }

    function rearrangeLetters() {
      if (root.hasAttribute("data-play-portfolio-opening")) return;
      observer.disconnect();
      if (motion.matches) return;

      let order = 0;
      for (const word of heading.querySelectorAll(".hero-name-word")) {
        const letters = [...word.querySelectorAll(".hero-name-letter")].filter(
          (letter) => /\p{L}/u.test(letter.textContent),
        );
        if (letters.length < 2) continue;

        const slots = letters.map((letter) => letter.getBoundingClientRect());
        const shuffled = [...slots];
        for (let index = shuffled.length - 1; index > 0; index -= 1) {
          const other = Math.floor(Math.random() * index);
          [shuffled[index], shuffled[other]] = [
            shuffled[other],
            shuffled[index],
          ];
        }

        letters.forEach((letter, index) => {
          const from = shuffled[index];
          const to = slots[index];
          const x = from.left - to.left + (from.width - to.width) / 2;
          const y = from.top - to.top;
          const lift = index % 2 === 0 ? -0.22 : 0.15;

          animations.push(
            letter.animate(
              [
                { transform: `translate(${x}px, ${y}px)`, opacity: 0.7 },
                {
                  transform: `translate(${x * 0.45}px, calc(${y * 0.4}px + ${lift}em))`,
                  offset: 0.5,
                },
                { transform: "translate(0, 0)", opacity: 1 },
              ],
              {
                delay: 240 + order * 24,
                duration: 650,
                easing: "cubic-bezier(0.22, 0.7, 0.3, 1)",
                fill: "backwards",
              },
            ),
          );
          order += 1;
        });
      }
    }

    const observer = new MutationObserver(rearrangeLetters);
    observer.observe(root, {
      attributeFilter: ["data-play-portfolio-opening"],
    });
    rearrangeLetters();
    motion.addEventListener("change", cancelAnimations);

    return () => {
      observer.disconnect();
      motion.removeEventListener("change", cancelAnimations);
      cancelAnimations();
    };
  }, []);

  return (
    <h1
      ref={headingRef}
      id="intro-title"
      className="hero-name"
      aria-label={name}
    >
      <AnimatedTitleLetters text={name} curved />
    </h1>
  );
}
