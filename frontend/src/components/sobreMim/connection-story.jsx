"use client";

import { useEffect, useRef, useState } from "react";
import {
  canScroll,
  keepsOwnScroll,
  portfolioScrollBlocked,
  portfolioWheel,
  scrollKeyDirection,
  wheelGesture,
} from "@/components/portfolio/panel-scroll";
import TypewrittenText, {
  storyRevealTiming,
} from "@/components/portfolio/typewritten-text";
import ProjectsInvitation from "@/components/projects/invitation";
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

const swipeThreshold = 28;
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
  projectsInvitation,
  publicPanel = false,
}) {
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(false);
  const [aligned, setAligned] = useState(false);
  const railRef = useRef(null);
  const storyRef = useRef(null);
  const viewportRef = useRef(null);
  const invitationFrameRef = useRef(null);
  const stepCount = blocks.length;

  useEffect(() => {
    const inset = getComputedStyle(document.documentElement).scrollPaddingTop;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (publicPanel) setVisible(entry.intersectionRatio >= 0.12);
        else if (entry.isIntersecting) setVisible(true);
      },
      publicPanel
        ? { threshold: 0.12, rootMargin: `-${inset} 0px 0px` }
        : { threshold: 0.01, rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(storyRef.current);
    return () => observer.disconnect();
  }, [publicPanel]);

  useEffect(() => {
    if (stepCount <= 1) return;
    const rail = railRef.current;
    const story = storyRef.current;
    const preview = story.closest("[data-portfolio-preview-scroll]");
    const scroller = preview ?? window;
    const root = document.documentElement;
    const main = publicPanel ? story.closest("main") : null;
    const wheel = publicPanel ? portfolioWheel : wheelGesture();

    function inputBlocked() {
      return (
        publicPanel &&
        (root.hasAttribute("data-portfolio-scrolling") ||
          portfolioScrollBlocked(main))
      );
    }

    function atStory() {
      const { offset, distance } = scrollPosition();
      return offset >= -2 && offset <= distance + 2;
    }
    let touchStart;
    let touchHandled = false;
    let inset;
    let distance;
    let railStart;
    let lastStep;
    let wasAtStory;
    let railVisible = false;
    let settleFrame;

    function scrollPosition() {
      const offset = preview
        ? preview.getBoundingClientRect().top +
          preview.clientTop +
          inset -
          rail.getBoundingClientRect().top
        : window.scrollY + inset - railStart;
      return { offset, distance, step: distance / (stepCount - 1) };
    }

    function syncStep() {
      const { offset, distance, step } = scrollPosition();
      const atStory = offset >= -2 && offset <= distance + 2;
      if (!preview && atStory !== wasAtStory) {
        root.toggleAttribute("data-about-scrolling", atStory);
        wasAtStory = atStory;
        setAligned(atStory);
      }
      if (step > 0) {
        const next = Math.max(
          0,
          Math.min(stepCount - 1, Math.round(offset / step)),
        );
        if (next !== lastStep) {
          lastStep = next;
          setActive(next);
        }
      }
    }

    function measureStory() {
      if (preview) {
        story.style.setProperty(
          "--story-scroll-height",
          `${preview.clientHeight}px`,
        );
        story.style.setProperty(
          "--story-height",
          `${story.getBoundingClientRect().height}px`,
        );
      }
      inset = Number.parseFloat(getComputedStyle(story).top);
      const railBounds = rail.getBoundingClientRect();
      railStart = railBounds.top + window.scrollY;
      distance = railBounds.height - story.getBoundingClientRect().height;
      syncStep();
    }

    function storyScrollDelta(delta) {
      const { offset, distance, step } = scrollPosition();
      if (step <= 0) return null;
      const tolerance = publicPanel ? 2 : 1;
      const index = Math.round(offset / step);
      if (publicPanel && (offset < -tolerance || offset > distance + tolerance))
        return null;
      if (!preview && delta < 0 && index <= 0) return null;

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
        event.shiftKey ||
        Math.abs(event.deltaY) <= Math.abs(event.deltaX) ||
        inputBlocked() ||
        (!preview && event.target.closest?.('[role="dialog"], dialog'))
      )
        return;

      const units = [1, 16, preview?.clientHeight ?? window.innerHeight];
      const deltaMode = event.deltaMode;
      const delta = event.deltaY * (units[deltaMode] ?? 1);
      const direction = Math.sign(delta);

      if (wheel.consumeTail(event, direction)) return;
      if (publicPanel && keepsOwnScroll(event.target, main, direction)) return;
      const top = storyScrollDelta(delta);
      if (top === null) return;

      event.preventDefault();
      wheel.remember(event, direction);
      scrollStory(top);
    }

    function startTouch(event) {
      touchStart =
        event.touches.length === 1 &&
        (!publicPanel || (!inputBlocked() && atStory())) &&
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
        inputBlocked() ||
        event.touches.length !== 1 ||
        !touchStart ||
        touch.identifier !== touchStart.identifier
      )
        return;
      if (touchHandled) {
        event.preventDefault();
        return;
      }
      const delta = touchStart.clientY - touch.clientY;
      if (Math.abs(delta) <= Math.abs(touchStart.clientX - touch.clientX))
        return;
      if (publicPanel && keepsOwnScroll(event.target, main, Math.sign(delta))) {
        touchStart = null;
        return;
      }
      const top = storyScrollDelta(delta);
      if (top === null) {
        if (publicPanel && Math.abs(delta) >= swipeThreshold) touchStart = null;
        return;
      }

      event.preventDefault();
      if (Math.abs(delta) >= swipeThreshold) {
        touchHandled = true;
        scrollStory(top);
      }
    }

    function handleKey(event) {
      const direction = scrollKeyDirection(event);
      if (!direction || inputBlocked() || !atStory()) return;
      if (
        !publicPanel &&
        event.target.closest?.("button, a, summary, [role='dialog'], dialog")
      )
        return;
      if (publicPanel) {
        if (keepsOwnScroll(event.target, main, direction)) return;
        const slide = story.querySelector('article[aria-hidden="false"]');
        if (canScroll(slide, direction)) {
          event.preventDefault();
          slide.scrollBy({
            top:
              direction *
              (event.key.startsWith("Arrow") ? 40 : slide.clientHeight * 0.85),
            behavior: "instant",
          });
          return;
        }
      }
      const top = storyScrollDelta(
        direction * (preview?.clientHeight ?? window.innerHeight),
      );
      if (top === null) return;
      event.preventDefault();
      if (!event.repeat) scrollStory(top);
    }

    const railVisibility = publicPanel
      ? new IntersectionObserver((entries) => {
          railVisible = entries.at(-1).isIntersecting;
          if (railVisible || wasAtStory) syncStep();
        })
      : null;
    railVisibility?.observe(rail);

    function onScroll() {
      if (
        !publicPanel ||
        ((railVisible || wasAtStory) &&
          !root.hasAttribute("data-portfolio-scrolling"))
      )
        syncStep();
    }

    function onScrollEnd() {
      if (!railVisible && !wasAtStory) return;
      cancelAnimationFrame(settleFrame);
      settleFrame = requestAnimationFrame(syncStep);
    }

    const observer = new ResizeObserver(measureStory);
    observer.observe(story);
    observer.observe(rail);
    if (preview) observer.observe(preview);
    const hero = main?.querySelector("#inicio");
    if (hero) observer.observe(hero);
    scroller.addEventListener("scroll", onScroll, { passive: true });
    if (publicPanel) document.addEventListener("scrollend", onScrollEnd);
    scroller.addEventListener("keydown", handleKey, true);
    window.addEventListener("resize", measureStory);
    scroller.addEventListener("wheel", handleWheel, {
      capture: true,
      passive: false,
    });
    scroller.addEventListener("touchstart", startTouch, { passive: true });
    scroller.addEventListener("touchmove", moveTouch, {
      capture: true,
      passive: false,
    });
    measureStory();

    return () => {
      if (!preview) root.removeAttribute("data-about-scrolling");
      observer.disconnect();
      railVisibility?.disconnect();
      cancelAnimationFrame(settleFrame);
      document.removeEventListener("scrollend", onScrollEnd);
      scroller.removeEventListener("scroll", onScroll);
      scroller.removeEventListener("keydown", handleKey, true);
      window.removeEventListener("resize", measureStory);
      scroller.removeEventListener("wheel", handleWheel, true);
      scroller.removeEventListener("touchstart", startTouch);
      scroller.removeEventListener("touchmove", moveTouch, true);
    };
  }, [publicPanel, stepCount]);

  return (
    <div
      ref={railRef}
      className={styles.rail}
      style={{ "--step-gaps": stepCount - 1 }}
    >
      <div
        ref={storyRef}
        data-about-story=""
        className={cn(
          styles.story,
          publicPanel && styles.panelStory,
          visible && styles.visible,
        )}
      >
        <div ref={viewportRef} className={styles.viewport} aria-live="polite">
          <div className={styles.track} style={{ "--active-step": active }}>
            {blocks.map((block, index) => {
              const text = blockText(block);
              const id = block.attrs?.i18nId;
              const scene = storyScene(id, index);
              const image = Object.hasOwn(images, id) ? images[id] : null;
              const playing =
                visible &&
                active === index &&
                (!publicPanel || stepCount === 1 || aligned);
              const { duration: revealDuration, letterInterval } =
                storyRevealTiming(text);
              const plain =
                block.type === "paragraph" &&
                !block.attrs?.textAlign &&
                block.content?.every(
                  (node) => node.type === "text" && !node.marks?.length,
                );
              const invitation = index === stepCount - 1 && projectsInvitation;
              const connectsToProjects =
                showProjectsArrow && index === stepCount - 1 && scene === 2;
              return (
                <article
                  className={cn(styles.slide, publicPanel && styles.panelSlide)}
                  key={block.attrs?.i18nId || index}
                  aria-hidden={active !== index}
                  inert={active !== index}
                >
                  <div
                    ref={invitation ? invitationFrameRef : undefined}
                    className={cn(
                      styles.slideLayout,
                      invitation && styles.withInvitation,
                    )}
                  >
                    <div
                      className={`${styles.scene} ${styles[`scene${scene}`]}`}
                    >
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
                            : animationLabels[english ? "en-US" : "pt-BR"][
                                scene
                              ]
                        }
                      />
                    </div>
                    {plain ? (
                      <TypewrittenText
                        as="p"
                        className={styles.caption}
                        emphasis={emphasis[scene]}
                        decorateEmphasis={
                          connectsToProjects
                            ? markProjectsArrowOrigin
                            : undefined
                        }
                        playing={playing}
                        letterInterval={letterInterval}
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
                    {invitation && (
                      <>
                        <div className={styles.invitation}>
                          <ProjectsInvitation
                            {...invitation}
                            playing={playing}
                          />
                        </div>
                        {playing && connectsToProjects && (
                          <ProjectsArrow storyRef={invitationFrameRef} />
                        )}
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
        {!publicPanel &&
          showProjectsArrow &&
          visible &&
          active === stepCount - 1 && (
            <ProjectsArrow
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
