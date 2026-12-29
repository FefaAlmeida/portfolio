"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import styles from "./typewritten-text.module.css";

export const typewritingLetterInterval = 20;

export function TypewritingLetters({ letters, start = 0, letterDelays }) {
  return letters.map((character, index) => {
    const position = start + index;
    return (
      <span
        className={styles.letter}
        style={{
          "--char-index": position,
          "--write-delay": letterDelays && `${letterDelays[position]}ms`,
        }}
        key={position}
      >
        {character}
      </span>
    );
  });
}

export default function TypewrittenText({
  as: Element,
  text,
  emphasis,
  italic,
  decorateEmphasis,
  revealOnScroll = false,
  trackCompletion = false,
  onTypingComplete,
  typingMilestone,
  playing,
  letterInterval = typewritingLetterInterval,
  letterDelays,
  inheritTypography = false,
  className,
  ...props
}) {
  const visualRef = useRef(null);
  const lastLetterIndex = Array.from(text.trimEnd()).length - 1;
  const milestoneIndex =
    typingMilestone &&
    Math.max(0, lastLetterIndex - typingMilestone.remainingCharacters);
  const italicMatch = italic && text.match(italic);

  function finishTyping({ currentTarget, target, pseudoElement }) {
    if (pseudoElement) return;
    const characterIndex = target.style?.getPropertyValue("--char-index");

    if (typingMilestone && characterIndex === String(milestoneIndex)) {
      typingMilestone.onReach();
    }
    if (characterIndex === String(lastLetterIndex)) {
      currentTarget.dataset.typewritingComplete = "";
      onTypingComplete?.();
    }
  }

  useEffect(() => {
    if (!revealOnScroll || typeof IntersectionObserver !== "function") return;

    const visual = visualRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        // A scroll can queue multiple snapshots of this intro before delivery.
        const entry = entries.at(-1);
        if (
          !entry.isIntersecting &&
          entry.boundingClientRect.top >=
            (entry.rootBounds?.bottom ?? window.innerHeight)
        ) {
          visual.dataset.typewriting = "pending";
          delete visual.dataset.typewritingComplete;
          delete visual.dataset.typewritingSkipped;
        } else if (entry.intersectionRatio >= 0.35) {
          visual.dataset.typewriting = "playing";
        } else if (
          trackCompletion &&
          !visual.hasAttribute("data-typewriting-complete") &&
          entry.boundingClientRect.bottom <= (entry.rootBounds?.top ?? 0)
        ) {
          visual.dataset.typewritingSkipped = "";
          visual.dataset.typewriting = "playing";
        }
      },
      { threshold: [0, 0.35] },
    );
    visual.dataset.typewriting = "pending";
    observer.observe(visual);
    return () => {
      observer.disconnect();
      delete visual.dataset.typewriting;
      delete visual.dataset.typewritingComplete;
      delete visual.dataset.typewritingSkipped;
    };
  }, [revealOnScroll, trackCompletion]);

  function renderLetters(value, offset = 0) {
    let characterIndex = offset;
    return value.split(emphasis).map((part, index) => {
      if (!part) return null;
      const start = characterIndex;
      const characters = Array.from(part);
      characterIndex += characters.length;
      const letters = (
        <TypewritingLetters
          key={start}
          letters={characters}
          start={start}
          letterDelays={letterDelays}
        />
      );

      return index % 2 === 1 ? (
        <span
          className={styles.emphasis}
          style={{
            "--end-index": characterIndex,
            "--underline-delay":
              letterDelays && `${letterDelays[characterIndex - 1]}ms`,
          }}
          key={start}
        >
          {letters}
          {decorateEmphasis?.(part)}
        </span>
      ) : (
        <span key={start}>{letters}</span>
      );
    });
  }

  function renderVisualText() {
    if (!italicMatch) return renderLetters(text);
    const [phrase] = italicMatch;
    const before = text.slice(0, italicMatch.index);
    const throughPhrase = before + phrase;
    return (
      <>
        {renderLetters(before)}
        <span data-typewriting-italic="">
          {renderLetters(phrase, Array.from(before).length)}
        </span>
        {renderLetters(
          text.slice(throughPhrase.length),
          Array.from(throughPhrase).length,
        )}
      </>
    );
  }

  return (
    <Element
      className={cn(!inheritTypography && styles.copy, className)}
      {...props}
    >
      <span className="sr-only">{text}</span>
      <span
        aria-hidden="true"
        className={styles.visual}
        ref={visualRef}
        onAnimationEnd={
          trackCompletion || onTypingComplete || typingMilestone
            ? finishTyping
            : undefined
        }
        data-typewriting={
          playing === undefined ? undefined : playing ? "playing" : "pending"
        }
        style={{ "--letter-interval": `${letterInterval}ms` }}
      >
        {renderVisualText()}
      </span>
    </Element>
  );
}
