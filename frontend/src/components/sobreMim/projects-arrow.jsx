"use client";

import { useLayoutEffect, useState } from "react";
import styles from "./connection-story.module.css";

const arrowTipToIntroGap = 54;

function getArrowPaths(width, height, loopWidth, tipScale, tail) {
  const loopHeight = Math.min(height * 0.68, 245);
  const crossing = `${loopWidth * 0.53} ${loopHeight * 0.5}`;
  const start = tail ? `${tail.x} ${tail.y}` : "0 0";
  const firstControl = tail
    ? `${tail.x} ${tail.y + Math.min(24, loopHeight * 0.3)}`
    : `${loopWidth * 0.31} ${-3 * tipScale}`;
  const shaft = [
    `M ${start}`,
    `C ${firstControl}, ${loopWidth * 0.61} ${loopHeight * 0.25}, ${crossing}`,
    `C ${loopWidth * 0.45} ${loopHeight * 0.75}, ${loopWidth * 0.15} ${loopHeight * 0.82}, ${loopWidth * 0.07} ${loopHeight * 0.68}`,
    `S ${loopWidth * 0.25} ${loopHeight * 0.38}, ${crossing}`,
    `S ${width * 0.94} ${height * 0.78}, ${width} ${height}`,
  ].join(" ");
  const tip = `M ${width - 16 * tipScale} ${height - 23 * tipScale} Q ${width - 4 * tipScale} ${height - 13 * tipScale}, ${width} ${height} Q ${width + 4 * tipScale} ${height - 13 * tipScale}, ${width + 16 * tipScale} ${height - 20 * tipScale}`;

  return { shaft, tip };
}

export default function ProjectsArrow({
  english,
  railRef,
  storyRef,
  viewportRef,
  step,
}) {
  const [line, setLine] = useState(null);
  const [drawn, setDrawn] = useState(false);

  useLayoutEffect(() => {
    const rail = railRef.current;
    const story = storyRef.current;
    const viewport = viewportRef.current;
    const preview = story.closest("[data-portfolio-preview-scroll]");
    const main = preview ?? story.closest("main");
    const origin = viewport.querySelector(
      'article[aria-hidden="false"] [data-projects-arrow-origin]',
    );
    if (!main || !origin) return;

    const observer = new ResizeObserver(updateLine);
    const stackedLayout = window.matchMedia(
      "(width < 34rem), (width < 48rem) and (height > 30rem)",
    );
    let intro;

    function updateLine() {
      const target = main.querySelector("[data-projects-intro]");
      if (!target) return;
      if (target !== intro) {
        if (intro) observer.unobserve(intro);
        intro = target;
        observer.observe(intro);
      }

      const frame = story.getBoundingClientRect();
      const releasedBottom = rail.getBoundingClientRect().bottom;
      const source = origin.parentElement.getBoundingClientRect();
      const destination = intro.getBoundingClientRect();
      const windowRect = viewport.getBoundingClientRect();
      const track = viewport.firstElementChild.getBoundingClientRect();
      const remainingSlide =
        track.left - windowRect.left + step * windowRect.width;
      const stacked = stackedLayout.matches;
      const left = Math.round(source.right + 7 - remainingSlide - frame.left);
      const top = Math.round(source.top + source.height * 0.55 - frame.top);
      let tail = null;
      if (english) {
        // Start on the lower stroke of the circle so the shaft clears "begin."
        const circle = origin.getBoundingClientRect();
        tail = {
          x: Math.round(
            circle.left +
              circle.width * 0.63 -
              remainingSlide -
              frame.left -
              left,
          ),
          y: Math.round(circle.top + circle.height * 0.79 - frame.top - top),
        };
      }
      // Anchor the drawing to the story's released position below the sticky range.
      const releasedTop = releasedBottom - frame.height;
      const height = Math.round(
        destination.top - releasedTop - top - arrowTipToIntroGap,
      );
      const awaitingRelease = releasedBottom - frame.bottom > 1;
      const sweep = stacked
        ? height * 0.68
        : Math.min(140, Math.max(50, height * 0.62));
      const start = frame.left + left;
      const end = stacked
        ? Math.min(start + sweep, frame.right - 12)
        : Math.min(
            destination.right - 12,
            Math.max(destination.left + 20, start + sweep),
          );
      const width = Math.round(end - start);
      const loopWidth = stacked
        ? Math.min(width, height * 0.56)
        : Math.max(48, Math.min(width, 120));
      setLine((previous) =>
        previous?.left === left &&
        previous.top === top &&
        previous.width === width &&
        previous.height === height &&
        previous.stacked === stacked &&
        previous.loopWidth === loopWidth &&
        previous.tail?.x === tail?.x &&
        previous.tail?.y === tail?.y &&
        previous.awaitingRelease === awaitingRelease
          ? previous
          : {
              left,
              top,
              width,
              height,
              stacked,
              loopWidth,
              tail,
              awaitingRelease,
            },
      );
    }

    observer.observe(main);
    observer.observe(rail);
    observer.observe(viewport);
    const scroller = preview ?? window;
    scroller.addEventListener("scroll", updateLine, { passive: true });
    stackedLayout.addEventListener("change", updateLine);
    document.fonts?.addEventListener("loadingdone", updateLine);
    updateLine();
    return () => {
      scroller.removeEventListener("scroll", updateLine);
      stackedLayout.removeEventListener("change", updateLine);
      document.fonts?.removeEventListener("loadingdone", updateLine);
      observer.disconnect();
    };
  }, [english, railRef, step, storyRef, viewportRef]);

  if (!line || line.height < 20) return null;
  const {
    left,
    top,
    width,
    height,
    stacked,
    loopWidth,
    tail,
    awaitingRelease,
  } = line;
  const tipScale = stacked ? Math.min(0.7, Math.max(0.45, height / 125)) : 1;
  const { shaft, tip } = getArrowPaths(
    width,
    height,
    loopWidth,
    tipScale,
    tail,
  );

  return (
    <svg
      className={styles.projectsArrow}
      style={{ left, top }}
      width="1"
      height="1"
      aria-hidden="true"
      data-projects-arrow={drawn ? "drawn" : "drawing"}
      data-awaiting-release={awaitingRelease ? "" : undefined}
    >
      <path pathLength="1" d={shaft} />
      <path pathLength="1" d={tip} onAnimationEnd={() => setDrawn(true)} />
    </svg>
  );
}
