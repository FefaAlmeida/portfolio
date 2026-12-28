"use client";

import { useEffect, useRef } from "react";

const cardRevealThreshold = 0.15;
const cardRevealInterval = 280;

export function useSectionReveal(
  items,
  { introText, typingSelector, pendingAttribute } = {},
) {
  const sectionRef = useRef(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: Content updates can replace observed elements.
  useEffect(() => {
    const container = sectionRef.current;
    const section = container?.closest("section");
    if (!section || typeof IntersectionObserver !== "function") return;

    const title = container.querySelector(".section-reveal-heading > h2");
    const typedIntro = typingSelector && section.querySelector(typingSelector);
    const cards = container.querySelectorAll(".section-reveal-card");
    const targets = [title, ...cards].filter(Boolean);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let nextCardReveal = 0;

    function waitingForIntro() {
      if (motion.matches) return false;
      if (pendingAttribute) return container.hasAttribute(pendingAttribute);
      return (
        typedIntro &&
        typedIntro.hasAttribute("data-typewriting") &&
        !typedIntro.hasAttribute("data-typewriting-complete")
      );
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleCards = new Set();
        for (const entry of entries) {
          const { target, isIntersecting, rootBounds } = entry;
          if (target === section) {
            // Replay the entrance after the visitor has gone back above the section.
            if (
              !isIntersecting &&
              rootBounds &&
              section.getBoundingClientRect().top >= rootBounds.bottom
            ) {
              nextCardReveal = 0;
              visibleCards.clear();
              if (typedIntro?.hasAttribute("data-typewriting")) {
                typedIntro.dataset.typewriting = "pending";
                delete typedIntro.dataset.typewritingComplete;
                delete typedIntro.dataset.typewritingSkipped;
              }
              for (const element of targets) {
                element.dataset.reveal = "pending";
                observer.observe(element);
              }
            }
            continue;
          }
          if (!isIntersecting) continue;

          if (target === title) {
            title.dataset.reveal = "playing";
          } else {
            // A jump can move the intro from below to above the viewport
            // without creating an intersection entry for it.
            if (
              typedIntro?.dataset.typewriting === "pending" &&
              typedIntro.getBoundingClientRect().bottom <=
                (rootBounds?.top ?? 0)
            ) {
              typedIntro.dataset.typewritingSkipped = "";
              typedIntro.dataset.typewriting = "playing";
            }
            if (
              waitingForIntro() ||
              entry.intersectionRatio < cardRevealThreshold
            ) {
              continue;
            }
            visibleCards.add(target);
            continue;
          }
          observer.unobserve(target);
        }

        if (visibleCards.size) {
          const now = performance.now();
          nextCardReveal = Math.max(nextCardReveal, now);
          // Schedule cards in grid order, even if intersections arrive out of order.
          for (const card of cards) {
            if (!visibleCards.has(card)) continue;
            card.style.setProperty(
              "--project-reveal-delay",
              `${Math.round(nextCardReveal - now)}ms`,
            );
            card.style.setProperty(
              "--project-reveal-duration",
              `${cardRevealInterval}ms`,
            );
            card.dataset.reveal = "playing";
            observer.unobserve(card);
            nextCardReveal += cardRevealInterval;
          }
        }
      },
      { threshold: [0, cardRevealThreshold] },
    );

    function observePendingCards() {
      if (waitingForIntro()) return;
      for (const card of cards) {
        if (card.dataset.reveal !== "pending") continue;
        // Cards already on screen need a new intersection entry after typing.
        observer.unobserve(card);
        observer.observe(card);
      }
    }

    const typingObserver =
      (typedIntro || pendingAttribute) &&
      new MutationObserver(observePendingCards);
    if (typedIntro) {
      typingObserver.observe(typedIntro, {
        attributeFilter: ["data-typewriting-complete"],
      });
    }
    if (pendingAttribute) {
      typingObserver.observe(container, {
        attributeFilter: [pendingAttribute],
      });
    }
    if (typingObserver) motion.addEventListener("change", observePendingCards);

    for (const element of targets) {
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
  }, [items, introText, typingSelector, pendingAttribute]);

  return sectionRef;
}
