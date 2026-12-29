"use client";

import { useEffect, useRef } from "react";

const cardRevealThreshold = 0.15;
const projectRevealInterval = 280;

export function useSectionReveal(
  items,
  introText,
  { typingSelector, sequenceProjects = Boolean(typingSelector) } = {},
) {
  const sectionRef = useRef(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: Content updates can replace observed elements.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver !== "function") return;

    const typedIntro = typingSelector && section.querySelector(typingSelector);
    const cards = section.querySelectorAll(".section-reveal-card");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let nextProjectReveal = 0;

    function waitingForTyping() {
      return (
        typedIntro &&
        !motion.matches &&
        typedIntro.hasAttribute("data-typewriting") &&
        !typedIntro.hasAttribute("data-typewriting-complete")
      );
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleProjects = new Set();
        for (const entry of entries) {
          const { target, isIntersecting, rootBounds } = entry;
          if (target === section) {
            // Replay the entrance after the visitor has gone back above the section.
            if (
              !isIntersecting &&
              rootBounds &&
              section.getBoundingClientRect().top >= rootBounds.bottom
            ) {
              nextProjectReveal = 0;
              visibleProjects.clear();
              for (const element of cards) {
                element.dataset.reveal = "pending";
                observer.observe(element);
              }
            }
            continue;
          }
          if (!isIntersecting) continue;

          // A jump can move the intro from below to above the viewport
          // without creating an intersection entry for it.
          if (
            typedIntro?.dataset.typewriting === "pending" &&
            typedIntro.getBoundingClientRect().bottom <= (rootBounds?.top ?? 0)
          ) {
            typedIntro.dataset.typewritingSkipped = "";
            typedIntro.dataset.typewriting = "playing";
          }
          if (
            waitingForTyping() ||
            entry.intersectionRatio < cardRevealThreshold
          ) {
            continue;
          }
          if (sequenceProjects) {
            visibleProjects.add(target);
            continue;
          }
          target.dataset.reveal = "playing";
          observer.unobserve(target);
        }

        if (visibleProjects.size) {
          const now = performance.now();
          nextProjectReveal = Math.max(nextProjectReveal, now);
          // Schedule cards in grid order, even if intersections arrive out of order.
          for (const card of cards) {
            if (!visibleProjects.has(card)) continue;
            card.style.setProperty(
              "--project-reveal-delay",
              `${Math.round(nextProjectReveal - now)}ms`,
            );
            card.style.setProperty(
              "--project-reveal-duration",
              `${projectRevealInterval}ms`,
            );
            card.dataset.reveal = "playing";
            observer.unobserve(card);
            nextProjectReveal += projectRevealInterval;
          }
        }
      },
      { threshold: [0, cardRevealThreshold] },
    );

    function observePendingCards() {
      if (waitingForTyping()) return;
      for (const card of cards) {
        if (card.dataset.reveal !== "pending") continue;
        // Cards already on screen need a new intersection entry after typing.
        observer.unobserve(card);
        observer.observe(card);
      }
    }

    const typingObserver =
      typedIntro && new MutationObserver(observePendingCards);
    if (typingObserver) {
      typingObserver.observe(typedIntro, {
        attributeFilter: ["data-typewriting-complete"],
      });
      motion.addEventListener("change", observePendingCards);
    }

    for (const element of cards) {
      element.dataset.reveal ??= "pending";
      if (element.dataset.reveal === "pending") observer.observe(element);
    }
    observer.observe(section);
    return () => {
      if (typingObserver) {
        typingObserver.disconnect();
        motion.removeEventListener("change", observePendingCards);
      }
      observer.disconnect();
    };
  }, [items, introText, typingSelector, sequenceProjects]);

  return sectionRef;
}
