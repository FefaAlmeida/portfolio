"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import styles from "./typewritten-text.module.css";

export const typewritingLetterInterval = 20;

export function storyRevealTiming(text) {
  const letterGaps = Math.max(1, Array.from(text.trimEnd()).length - 1);
  const duration = Math.min(950, letterGaps * typewritingLetterInterval);
  return { duration, letterInterval: duration / letterGaps };
}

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
  playing,
  letterInterval = typewritingLetterInterval,
  letterDelays,
  inheritTypography = false,
  className,
  ...props
}) {
  const visualRef = useRef(null);
  const lastLetterIndex = Array.from(text.trimEnd()).length - 1;

  function finishTyping({ currentTarget, target, pseudoElement }) {
    if (
      !pseudoElement &&
      target.style?.getPropertyValue("--char-index") === String(lastLetterIndex)
    ) {
      currentTarget.dataset.typewritingComplete = "";
    }
  }

  const [hasPlayed, setHasPlayed] = useState(false);
  useEffect(() => {
    if (playing) setHasPlayed(true);
  }, [playing]);

  useEffect(() => {
    if (
      !revealOnScroll ||
      !text.trim() ||
      typeof IntersectionObserver !== "function"
    )
      return;

    const visual = visualRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        if (visual.dataset.typewriting === "playing") {
          observer.disconnect();
          return;
        }
        const entry = entries.at(-1);
        const skipped =
          trackCompletion &&
          entry.boundingClientRect.bottom <= (entry.rootBounds?.top ?? 0);
        if (entry.intersectionRatio >= 0.35 || skipped) {
          if (skipped) visual.dataset.typewritingSkipped = "";
          visual.dataset.typewriting = "playing";
          observer.disconnect();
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
  }, [revealOnScroll, text, trackCompletion]);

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

  function renderText() {
    const match = italic && text.match(italic);
    if (!match) return renderLetters(text);
    const [phrase] = match;
    const before = text.slice(0, match.index);
    const end = before.length + phrase.length;
    const offset = Array.from(before).length;
    return (
      <>
        {renderLetters(before)}
        <em>{renderLetters(phrase, offset)}</em>
        {renderLetters(text.slice(end), offset + Array.from(phrase).length)}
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
        onAnimationEnd={trackCompletion ? finishTyping : undefined}
        data-typewriting={
          playing || hasPlayed
            ? "playing"
            : playing === false
              ? "pending"
              : undefined
        }
        style={{ "--letter-interval": `${letterInterval}ms` }}
      >
        {renderText()}
      </span>
    </Element>
  );
}
