"use client";

import { useEffect, useRef } from "react";

const cardRevealThreshold = 0.15;
const projectRevealInterval = 280;

export function useSectionReveal(items, titleText, introText, typingSelector) {
  const sectionRef = useRef(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: Content updates can replace observed elements.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver !== "function") return;

    const title = section.querySelector(".section-reveal-heading > h2");
    const intro = section.querySelector(".section-reveal-intro");
    const typedIntro = typingSelector && section.querySelector(typingSelector);
    const cards = section.querySelectorAll(".section-reveal-card");
    const targets = [title, intro, ...cards].filter(Boolean);
    const lastTitleLetter = title?.lastElementChild?.lastElementChild;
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

    function finishTitle({ animationName }) {
      if (
        intro &&
        animationName === "section-letter-enter" &&
        title?.dataset.reveal === "playing"
      ) {
        intro.dataset.reveal = "playing";
      }
    }

    lastTitleLetter?.addEventListener("animationend", finishTitle);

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

          if (target === title || target === intro) {
            if (title) title.dataset.reveal = "playing";
            if (intro && !lastTitleLetter) intro.dataset.reveal = "playing";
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
              waitingForTyping() ||
              entry.intersectionRatio < cardRevealThreshold
            ) {
              continue;
            }
            if (typedIntro) {
              visibleProjects.add(target);
              continue;
            }
            target.dataset.reveal = "playing";
          }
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

    for (const element of targets) {
      element.dataset.reveal ??= "pending";
      if (element.dataset.reveal === "pending") observer.observe(element);
    }
    observer.observe(section);
    return () => {
      lastTitleLetter?.removeEventListener("animationend", finishTitle);
      if (typingObserver) {
        typingObserver.disconnect();
        motion.removeEventListener("change", observePendingCards);
      }
      observer.disconnect();
    };
  }, [items, titleText, introText, typingSelector]);

  return sectionRef;
}

export function SectionRevealIntro({ text }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span className="section-reveal-intro block" aria-hidden="true">
        {Array.from(text.normalize("NFC"), (character, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: Animation delays identify characters by position.
          <span key={index} style={{ "--character-index": index }}>
            {character}
          </span>
        ))}
      </span>
    </>
  );
}
