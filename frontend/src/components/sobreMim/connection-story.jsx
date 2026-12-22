"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import TypewrittenText, {
  typewritingLetterInterval,
} from "@/components/portfolio/typewritten-text";
import RichText from "@/components/rich-text";
import { cn } from "@/lib/utils";
import styles from "./connection-story.module.css";
import MagnifierParticles from "./magnifier-particles";
import { storyImages, storyScene } from "./story-images";

const emphasis = [
  /(mundo|porquês|questionar|world|whys|question)/i,
  /(conecta|conectam|consequências|connect|connections|consequences)/i,
  /(conexões|soluções|connections|solutions)/i,
];
const animationLabels = {
  "pt-BR": [
    "Animar a lupa em partículas",
    "Animar o cérebro em partículas",
    "Animar a engrenagem em partículas",
  ],
  "en-US": [
    "Animate the particle magnifying glass",
    "Animate the particle brain",
    "Animate the particle gear",
  ],
};

const wheelGesturePause = 180;
const swipeThreshold = 36;
const maxRevealDuration = 950;

function blockText(block) {
  return block.text ?? block.content?.map(blockText).join("") ?? "";
}

export default function ConnectionStory({ english, blocks, images = {} }) {
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(false);
  const activeRef = useRef(0);
  const storyRef = useRef(null);
  const swipeStart = useRef(null);
  const stepsId = useId();
  const stepCount = blocks.length;

  const moveStep = useCallback(
    (direction) => {
      const next = activeRef.current + direction;
      if (next < 0 || next >= stepCount) return false;

      activeRef.current = next;
      setActive(next);
      return true;
    },
    [stepCount],
  );

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible(true);
      },
      { threshold: 0.01, rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(storyRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const story = storyRef.current;
    let wheelDirection = 0;
    let lastWheelTime = -Infinity;

    function isReadingStory() {
      const { top, bottom } = story.getBoundingClientRect();
      const viewportCenter = window.innerHeight / 2;
      return top <= viewportCenter && bottom > viewportCenter;
    }

    function handleWheel(event) {
      if (
        !event.cancelable ||
        event.defaultPrevented ||
        event.ctrlKey ||
        Math.abs(event.deltaY) <= Math.abs(event.deltaX) ||
        event.target.closest?.('[role="dialog"], dialog')
      )
        return;

      const direction = Math.sign(event.deltaY);
      const next = activeRef.current + direction;
      if (next < 0 || next >= stepCount) {
        wheelDirection = 0;
        return;
      }

      // A trackpad can keep emitting wheel events after the fingers are lifted.
      if (
        direction === wheelDirection &&
        event.timeStamp - lastWheelTime < wheelGesturePause
      ) {
        event.preventDefault();
        lastWheelTime = event.timeStamp;
        return;
      }

      if (!isReadingStory() || !moveStep(direction)) return;

      event.preventDefault();
      wheelDirection = direction;
      lastWheelTime = event.timeStamp;
    }

    window.addEventListener("wheel", handleWheel, { passive: false });
    return () => window.removeEventListener("wheel", handleWheel);
  }, [stepCount, moveStep]);

  function startSwipe(event) {
    swipeStart.current = event.touches.length === 1 ? event.touches[0] : null;
  }

  function finishSwipe(event) {
    const start = swipeStart.current;
    swipeStart.current = null;
    const end = event.changedTouches[0];
    if (!start || end?.identifier !== start.identifier) return;

    const dx = start.clientX - end.clientX;
    const dy = start.clientY - end.clientY;
    if (Math.abs(dx) >= swipeThreshold && Math.abs(dx) > Math.abs(dy)) {
      moveStep(Math.sign(dx));
    }
  }

  return (
    <div
      ref={storyRef}
      className={`${styles.story} ${visible ? styles.visible : ""}`}
    >
      <div
        id={stepsId}
        className={styles.viewport}
        aria-live="polite"
        onTouchStart={startSwipe}
        onTouchEnd={finishSwipe}
        onTouchCancel={() => {
          swipeStart.current = null;
        }}
      >
        <div className={styles.track} style={{ "--active-step": active }}>
          {blocks.map((block, index) => {
            const text = blockText(block);
            const id = block.attrs?.i18nId;
            const scene = storyScene(id, index);
            const image = Object.hasOwn(images, id) ? images[id] : null;
            const playing = visible && active === index;
            const letterGaps = Math.max(1, Array.from(text).length - 1);
            const revealDuration = Math.min(
              maxRevealDuration,
              letterGaps * typewritingLetterInterval,
            );
            const plain =
              block.type === "paragraph" &&
              !block.attrs?.textAlign &&
              block.content?.every(
                (node) => node.type === "text" && !node.marks?.length,
              );
            return (
              <article
                className={styles.slide}
                key={block.attrs?.i18nId || index}
                aria-hidden={active !== index}
                inert={active !== index}
              >
                <div className={`${styles.scene} ${styles[`scene${scene}`]}`}>
                  <MagnifierParticles
                    className={cn(
                      styles.lens,
                      !image && [null, styles.brain, styles.gear][scene],
                    )}
                    imageSrc={
                      image ? `/api/media/${image}` : storyImages[scene]
                    }
                    customImage={Boolean(image)}
                    formationActive={playing}
                    prepareImage={
                      playing ||
                      (visible && !image && Math.abs(active - index) === 1)
                    }
                    formationDuration={revealDuration}
                    label={
                      image
                        ? english
                          ? "Animate the image particles"
                          : "Animar as partículas da imagem"
                        : animationLabels[english ? "en-US" : "pt-BR"][scene]
                    }
                  />
                </div>
                {plain ? (
                  <TypewrittenText
                    as="p"
                    className={styles.caption}
                    emphasis={emphasis[scene]}
                    playing={playing}
                    letterInterval={revealDuration / letterGaps}
                    text={text}
                  />
                ) : (
                  <RichText
                    className={
                      styles.caption +
                      " font-serif text-xl leading-snug md:text-2xl"
                    }
                    value={{ type: "doc", content: [block] }}
                  />
                )}
              </article>
            );
          })}
        </div>
      </div>
      {stepCount > 1 && (
        <div className={styles.controls}>
          <button
            type="button"
            aria-label={english ? "Previous slide" : "Voltar à etapa anterior"}
            aria-controls={stepsId}
            aria-disabled={active === 0}
            onClick={() => moveStep(-1)}
          >
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={english ? "Next slide" : "Avançar para a próxima etapa"}
            aria-controls={stepsId}
            aria-disabled={active === stepCount - 1}
            onClick={() => moveStep(1)}
          >
            <ArrowRight size={20} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
