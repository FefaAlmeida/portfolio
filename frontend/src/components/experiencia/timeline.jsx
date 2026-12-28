"use client";

import { useEffect, useId, useRef, useState } from "react";

const jointColor = "var(--experience-timeline-joint)";
const centerColor = "var(--experience-timeline-center)";

export default function ExperienceTimeline() {
  const ref = useRef(null);
  const id = useId();
  const [segments, setSegments] = useState([]);
  const [drawnBranches, setDrawnBranches] = useState(() => new Set());

  useEffect(() => {
    const timeline = ref.current;
    const stories = timeline.parentElement;
    const section = stories.closest("section");
    const items = [...stories.querySelectorAll(":scope > article")];
    const dates = items.map((item) => item.querySelector(".experience-date"));
    const textBlocks = items.map((item) =>
      item.querySelectorAll("[data-experience-typewriting]"),
    );
    const playing = new Set();
    const desktop = matchMedia("(min-width: 48rem)");
    const supportsScrollAnimation = CSS.supports(
      "view-timeline: --experience-axis block calc(100% - 1px) 0px",
    );
    const scrollport = stories.closest(".project-dialog-scroll");
    const scrollTarget = scrollport ?? window;
    let frame;
    let revealFrame;
    function measure() {
      const origin = stories.getBoundingClientRect();
      const isDesktop = desktop.matches;
      // On mobile the SVG is inset to line up with the date markers.
      const axis = isDesktop ? origin.width / 2 : 1;
      const boxes = items.map((item, index) => {
        const date = dates[index].getBoundingClientRect();
        const textOnLeft = date.left - origin.left < axis;
        return {
          itemId: item.id,
          hasImage: !item.classList.contains("experience-story-no-image"),
          axis,
          x: textOnLeft
            ? date.right - origin.left + 24
            : date.left - origin.left - 24,
          y: date.top - origin.top + date.height / 2,
        };
      });
      setSegments(
        boxes.map((box, index) => ({
          ...box,
          next: boxes[index + 1] || {
            y: isDesktop
              ? section.getBoundingClientRect().bottom - origin.top
              : box.y,
          },
        })),
      );
    }
    function schedule() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
      scheduleReveal();
    }
    const observer = new ResizeObserver(schedule);
    observer.observe(stories);
    observer.observe(section);
    observer.observe(timeline);
    for (const item of items) observer.observe(item);
    function revealReachedDates() {
      revealFrame = undefined;
      const bottom = scrollport
        ? scrollport.getBoundingClientRect().top +
          scrollport.clientTop +
          scrollport.clientHeight
        : document.documentElement.clientHeight;
      if (!supportsScrollAnimation) {
        const { top, height } = timeline.getBoundingClientRect();
        const hidden = Math.min(height, Math.max(0, top + height - bottom + 1));
        timeline.style.setProperty(
          "--experience-timeline-hidden",
          `${hidden}px`,
        );
      }
      // The SVG clip follows the bottom edge within its 1px view-timeline inset.
      const introComplete = !stories.hasAttribute(
        "data-experience-intro-pending",
      );
      let changed = false;
      items.forEach((item, index) => {
        const wasPlaying = playing.has(item.id);
        const { top, height } = dates[index].getBoundingClientRect();
        // Keep the sequence running while the date is still partly visible.
        const reached = wasPlaying
          ? top < bottom
          : top + height / 2 <= bottom - 1;
        const shouldPlay = introComplete && reached;
        if (shouldPlay === wasPlaying) return;

        const state = shouldPlay ? "playing" : "pending";
        item.dataset.experienceSequence = state;
        for (const text of textBlocks[index]) text.dataset.typewriting = state;
        if (shouldPlay) playing.add(item.id);
        else playing.delete(item.id);
        changed = true;
      });
      if (changed) setDrawnBranches(new Set(playing));
    }

    function scheduleReveal() {
      if (revealFrame === undefined) {
        revealFrame = requestAnimationFrame(revealReachedDates);
      }
    }

    function clearSequence() {
      for (const item of items) delete item.dataset.experienceSequence;
      for (const block of textBlocks) {
        for (const text of block) delete text.dataset.typewriting;
      }
    }

    for (const item of items) item.dataset.experienceSequence = "pending";
    for (const block of textBlocks) {
      for (const text of block) text.dataset.typewriting = "pending";
    }

    desktop.addEventListener("change", schedule);
    scrollTarget.addEventListener("scroll", scheduleReveal, { passive: true });
    window.addEventListener("resize", scheduleReveal);
    const introObserver = new MutationObserver(scheduleReveal);
    introObserver.observe(stories, {
      attributeFilter: ["data-experience-intro-pending"],
    });
    schedule();

    return () => {
      observer.disconnect();
      introObserver.disconnect();
      desktop.removeEventListener("change", schedule);
      scrollTarget.removeEventListener("scroll", scheduleReveal);
      window.removeEventListener("resize", scheduleReveal);
      clearSequence();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(revealFrame);
    };
  }, []);

  return (
    <svg
      ref={ref}
      aria-hidden="true"
      className="experience-timeline pointer-events-none absolute inset-0 w-full overflow-visible"
      style={{ height: segments.at(-1)?.next.y ?? "100%" }}
    >
      {segments.map((segment, index) => {
        const { itemId, hasImage, x, y, axis, next } = segment;
        const gradient = `${id}-${index}`;
        const hasNextDate = index < segments.length - 1;
        return (
          <g key={gradient}>
            <defs>
              <linearGradient
                id={gradient}
                gradientUnits="userSpaceOnUse"
                x1="0"
                x2="0"
                y1={y}
                y2={next.y}
              >
                <stop offset="0%" stopColor={jointColor} />
                <stop offset="8%" stopColor={jointColor} stopOpacity="0.94" />
                <stop offset="38%" stopColor={centerColor} stopOpacity="0.72" />
                <stop offset="62%" stopColor={centerColor} stopOpacity="0.72" />
                {hasNextDate && (
                  <stop
                    offset="92%"
                    stopColor={jointColor}
                    stopOpacity="0.94"
                  />
                )}
                <stop
                  offset="100%"
                  stopColor={hasNextDate ? jointColor : centerColor}
                  stopOpacity={hasNextDate ? 1 : 0.18}
                />
              </linearGradient>
            </defs>
            <path
              className="experience-timeline-axis"
              d={`M ${axis} ${y} V ${next.y}`}
              fill="none"
              stroke={`url(#${gradient})`}
              strokeWidth="2"
            />
            <g
              className="experience-timeline-branch"
              data-drawn={drawnBranches.has(itemId)}
              data-no-image={!hasImage || undefined}
            >
              <path
                d={`M ${axis} ${y} H ${x}`}
                pathLength="1"
                fill="none"
                stroke={jointColor}
                strokeWidth="2"
              />
              <circle
                cx={x}
                cy={y}
                r="6"
                fill="var(--background)"
                stroke="var(--primary)"
              />
              <circle cx={x} cy={y} r="3" fill="var(--primary)" />
            </g>
          </g>
        );
      })}
    </svg>
  );
}
