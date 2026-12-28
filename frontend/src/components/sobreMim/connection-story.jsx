"use client";

import { useEffect, useRef, useState } from "react";
import TypewrittenText, {
  typewritingLetterInterval,
} from "@/components/portfolio/typewritten-text";
import RichText from "@/components/rich-text";
import { cn } from "@/lib/utils";
import styles from "./connection-story.module.css";
import MagnifierParticles from "./magnifier-particles";
import ProjectsArrow from "./projects-arrow";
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
const swipeThreshold = 28;
const maxRevealDuration = 950;
const solutions = /^(soluções|solutions)$/i;

function blockText(block) {
  return block.text ?? block.content?.map(blockText).join("") ?? "";
}

function markProjectsArrowOrigin(word) {
  if (!solutions.test(word)) return null;
  return (
    <svg
      aria-hidden="true"
      className={styles.solutionsCircle}
      data-projects-arrow-origin=""
      viewBox="0 0 120 40"
      preserveAspectRatio="none"
    >
      <path
        d="M 116 6 C 107 -1 80 0 48 8 C 17 15 -3 27 2 35 C 7 42 34 39 67 30 C 96 22 124 13 116 6"
        pathLength="1"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d="M 118 11 C 109 4 83 3 53 7 C 24 11 0 19 1 28 C 2 36 32 37 65 33 C 97 29 124 20 118 11"
        pathLength="1"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export default function ConnectionStory({
  english,
  blocks,
  images = {},
  mediaBase = "/api/media",
  showProjectsArrow = false,
}) {
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(false);
  const railRef = useRef(null);
  const storyRef = useRef(null);
  const viewportRef = useRef(null);
  const stepCount = blocks.length;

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
    if (stepCount <= 1) return;
    const rail = railRef.current;
    const story = storyRef.current;
    const preview = story.closest("[data-portfolio-preview-scroll]");
    const scroller = preview ?? window;
    let wheelDirection = 0;
    let lastWheelTime = -Infinity;
    let touchStart;
    let touchHandled = false;

    function scrollPosition() {
      const { top, height } = rail.getBoundingClientRect();
      const inset = Number.parseFloat(getComputedStyle(story).top);
      const distance = height - story.getBoundingClientRect().height;
      const scrollTop = preview
        ? preview.getBoundingClientRect().top + preview.clientTop
        : 0;
      return { offset: scrollTop + inset - top, distance, step: distance / (stepCount - 1) };
    }

    function syncStep() {
      const { offset, step } = scrollPosition();
      if (step > 0) {
        setActive(Math.max(0, Math.min(stepCount - 1, Math.round(offset / step))));
      }
    }

    function measureStory() {
      if (preview) {
        story.style.setProperty("--story-scroll-height", `${preview.clientHeight}px`);
      }
      story.style.setProperty("--story-height", `${story.getBoundingClientRect().height}px`);
      syncStep();
    }

    function storyScrollDelta(delta) {
      const { offset, distance, step } = scrollPosition();
      const tolerance = 1;
      const index = Math.round(offset / step);
      let target;
      if (delta > 0 && offset < distance - tolerance && offset + delta >= 0) {
        target = offset < -tolerance ? 0 : (index + 1) * step;
      }
      if (delta < 0 && offset > tolerance && offset + delta <= distance) {
        target = offset > distance + tolerance ? distance : (index - 1) * step;
      }
      if (target === undefined) return null;
      return Math.max(0, Math.min(distance, target)) - offset;
    }

    function scrollStory(top) {
      scroller.scrollBy({ top, behavior: "instant" });
      syncStep();
    }

    function handleWheel(event) {
      if (
        !event.cancelable ||
        event.defaultPrevented ||
        event.ctrlKey ||
        Math.abs(event.deltaY) <= Math.abs(event.deltaX) ||
        (!preview && event.target.closest?.('[role="dialog"], dialog'))
      ) return;

      const units = [1, 16, preview?.clientHeight ?? window.innerHeight];
      const deltaMode = event.deltaMode;
      const delta = event.deltaY * (units[deltaMode] ?? 1);
      const direction = Math.sign(delta);

      // Consume the rest of a trackpad gesture, including at the first and last cards.
      if (direction === wheelDirection && event.timeStamp - lastWheelTime < wheelGesturePause) {
        event.preventDefault();
        lastWheelTime = event.timeStamp;
        return;
      }

      const top = storyScrollDelta(delta);
      if (top === null) {
        wheelDirection = 0;
        return;
      }

      event.preventDefault();
      wheelDirection = direction;
      lastWheelTime = event.timeStamp;
      scrollStory(top);
    }

    function startTouch(event) {
      touchStart =
        event.touches.length === 1 &&
        (preview || !event.target.closest?.('[role="dialog"], dialog'))
          ? event.touches[0]
          : null;
      touchHandled = false;
    }

    function moveTouch(event) {
      const touch = event.touches[0];
      if (
        !event.cancelable ||
        event.defaultPrevented ||
        event.touches.length !== 1 ||
        !touchStart ||
        touch.identifier !== touchStart.identifier
      ) return;
      if (touchHandled) {
        event.preventDefault();
        return;
      }
      const delta = touchStart.clientY - touch.clientY;
      if (Math.abs(delta) <= Math.abs(touchStart.clientX - touch.clientX)) return;
      const top = storyScrollDelta(delta);
      if (top === null) return;

      event.preventDefault();
      if (Math.abs(delta) >= swipeThreshold) {
        touchHandled = true;
        scrollStory(top);
      }
    }

    const observer = new ResizeObserver(measureStory);
    observer.observe(story);
    if (preview) observer.observe(preview);
    scroller.addEventListener("scroll", syncStep, { passive: true });
    window.addEventListener("resize", syncStep);
    scroller.addEventListener("wheel", handleWheel, { passive: false });
    scroller.addEventListener("touchstart", startTouch, { passive: true });
    scroller.addEventListener("touchmove", moveTouch, { passive: false });
    measureStory();

    return () => {
      observer.disconnect();
      scroller.removeEventListener("scroll", syncStep);
      window.removeEventListener("resize", syncStep);
      scroller.removeEventListener("wheel", handleWheel);
      scroller.removeEventListener("touchstart", startTouch);
      scroller.removeEventListener("touchmove", moveTouch);
    };
  }, [stepCount]);

  return (
    <div
      ref={railRef}
      className={styles.rail}
      style={{ "--step-gaps": stepCount - 1 }}
    >
      <div
        ref={storyRef}
        className={`${styles.story} ${visible ? styles.visible : ""}`}
      >
        <div
          ref={viewportRef}
          className={styles.viewport}
          aria-live="polite"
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
              const connectsToProjects =
                showProjectsArrow && index === stepCount - 1 && scene === 2;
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
                        image ? `${mediaBase}/${image}` : storyImages[scene]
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
                      decorateEmphasis={
                        connectsToProjects ? markProjectsArrowOrigin : undefined
                      }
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
        {showProjectsArrow && visible && active === stepCount - 1 && (
          <ProjectsArrow
            english={english}
            railRef={railRef}
            storyRef={storyRef}
            viewportRef={viewportRef}
            step={active}
          />
        )}
      </div>
    </div>
  );
}
