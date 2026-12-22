"use client";

import { useEffect, useRef } from "react";

const cardRevealThreshold = 0.15;

export function useSectionReveal(items, titleText, introText) {
  const sectionRef = useRef(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: Content updates can replace observed elements.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver !== "function") return;

    const title = section.querySelector(".section-reveal-heading > h2");
    const intro = section.querySelector(".section-reveal-intro");
    const cards = section.querySelectorAll(".section-reveal-card");
    const targets = [title, intro, ...cards];
    const lastTitleLetter = title.lastElementChild?.lastElementChild;

    function finishTitle({ animationName }) {
      if (
        animationName === "section-letter-enter" &&
        title.dataset.reveal === "playing"
      ) {
        intro.dataset.reveal = "playing";
      }
    }

    lastTitleLetter?.addEventListener("animationend", finishTitle);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const { target, isIntersecting, boundingClientRect, rootBounds } =
            entry;
          if (target === section) {
            // Replay the entrance after the visitor has gone back above the section.
            if (
              !isIntersecting &&
              rootBounds &&
              boundingClientRect.top >= rootBounds.bottom
            ) {
              for (const element of targets) {
                element.dataset.reveal = "pending";
                observer.observe(element);
              }
            }
            continue;
          }
          if (!isIntersecting) continue;

          if (target === title || target === intro) {
            title.dataset.reveal = "playing";
            if (!lastTitleLetter) intro.dataset.reveal = "playing";
          } else {
            if (entry.intersectionRatio < cardRevealThreshold) continue;
            target.dataset.reveal = "playing";
          }
          observer.unobserve(target);
        }
      },
      { threshold: [0, cardRevealThreshold] },
    );

    for (const element of targets) {
      element.dataset.reveal ??= "pending";
      if (element.dataset.reveal === "pending") observer.observe(element);
    }
    observer.observe(section);
    return () => {
      lastTitleLetter?.removeEventListener("animationend", finishTitle);
      observer.disconnect();
    };
  }, [items, titleText, introText]);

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
