"use client";

import { useLayoutEffect, useState } from "react";
import styles from "./connection-story.module.css";

const arrowTipToIntroGap = 54;
const mobileTipInset = 42;
const mobileTipAngle = 30;
const mobileTipSlope = Math.tan((mobileTipAngle * Math.PI) / 180);

export default function ProjectsArrow({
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
    )?.parentElement;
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
      const source = origin.getBoundingClientRect();
      const destination = intro.getBoundingClientRect();
      const windowRect = viewport.getBoundingClientRect();
      const track = viewport.firstElementChild.getBoundingClientRect();
      const remainingSlide =
        track.left - windowRect.left + step * windowRect.width;
      const left = Math.round(source.right + 7 - remainingSlide - frame.left);
      const top = Math.round(source.top + source.height * 0.55 - frame.top);
      // Anchor the drawing to the story's released position below the sticky range.
      const releasedTop = releasedBottom - frame.height;
      const height = Math.round(
        destination.top - releasedTop - top - arrowTipToIntroGap,
      );
      const awaitingRelease = releasedBottom - frame.bottom > 1;
      const stacked = stackedLayout.matches;
      const sweep = Math.min(140, Math.max(50, height * 0.62));
      const end = stacked
        ? destination.left + mobileTipInset
        : Math.min(
            destination.right - 12,
            Math.max(destination.left + 20, frame.left + left + sweep),
          );
      const width = Math.round(end - frame.left - left);
      const loopWidth = stacked
        ? Math.min(62, Math.max(16, frame.right - frame.left - left - 8))
        : Math.max(48, Math.min(width, 120));
      setLine((previous) =>
        previous?.left === left &&
        previous.top === top &&
        previous.width === width &&
        previous.height === height &&
        previous.stacked === stacked &&
        previous.loopWidth === loopWidth &&
        previous.awaitingRelease === awaitingRelease
          ? previous
          : { left, top, width, height, stacked, loopWidth, awaitingRelease },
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
  }, [railRef, step, storyRef, viewportRef]);

  if (!line || line.height < 20) return null;
  const { left, top, width, height, stacked, loopWidth, awaitingRelease } = line;
  const loopHeight = Math.min(height * 0.68, 245);
  const crossing = `${loopWidth * 0.53} ${loopHeight * 0.5}`;
  const endControl = stacked
    ? `${width + height * 0.44 * mobileTipSlope} ${height * 0.56}`
    : `${width * 0.94} ${height * 0.78}`;
  const shaft = [
    "M 0 0",
    `C ${loopWidth * 0.31} -3, ${loopWidth * 0.61} ${loopHeight * 0.25}, ${crossing}`,
    `C ${loopWidth * 0.45} ${loopHeight * 0.75}, ${loopWidth * 0.15} ${loopHeight * 0.82}, ${loopWidth * 0.07} ${loopHeight * 0.68}`,
    `S ${loopWidth * 0.25} ${loopHeight * 0.38}, ${crossing}`,
    `S ${endControl}, ${width} ${height}`,
  ].join(" ");
  const tip = `M ${width - 16} ${height - 23} Q ${width - 4} ${height - 13}, ${width} ${height} Q ${width + 4} ${height - 13}, ${width + 16} ${height - 20}`;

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
      <path
        pathLength="1"
        d={tip}
        transform={
          stacked ? `rotate(${mobileTipAngle} ${width} ${height})` : undefined
        }
        onAnimationEnd={() => setDrawn(true)}
      />
    </svg>
  );
}
