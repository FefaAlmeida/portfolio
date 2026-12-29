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
    const stories = ref.current.parentElement;
    const section = stories.closest("section");
    const items = [...stories.querySelectorAll(":scope > article")];
    const dates = items.map((item) => item.querySelector(".experience-date"));
    const textBlocks = items.map((item) =>
      item.querySelectorAll("[data-experience-typewriting]"),
    );
    const playing = new Set();
    const written = new Set();
    const writing = new Set();
    const desktop = matchMedia("(min-width: 48rem)");
    const scrollport = stories.closest(".project-dialog-scroll");
    const scrollTarget = scrollport ?? window;
    let frame;
    let revealFrame;
    let dateOffsets = [];
    function measure() {
      const origin = stories.getBoundingClientRect();
      const axis = origin.width / 2;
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
          top: date.top - origin.top,
          end: item.getBoundingClientRect().bottom - origin.top,
          y: date.top - origin.top + date.height / 2,
        };
      });
      dateOffsets = boxes;
      setSegments(
        boxes.map((box, index) => ({
          ...box,
          next: boxes[index + 1] || {
            y: section.getBoundingClientRect().bottom - origin.top,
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
    for (const item of items) observer.observe(item);
    function revealReachedDates() {
      revealFrame = undefined;
      if (!desktop.matches || !dateOffsets.length) return;
      const origin = stories.getBoundingClientRect().top;
      const viewportTop = scrollport
        ? scrollport.getBoundingClientRect().top + scrollport.clientTop
        : 0;
      const bottom =
        viewportTop + (scrollport?.clientHeight ?? window.innerHeight);
      // The SVG clip follows the bottom edge within its 1px view-timeline inset.
      let changed = false;
      items.forEach((item, index) => {
        const wasPlaying = playing.has(item.id);
        const { top, y, end } = dateOffsets[index];
        const past = origin + end <= viewportTop;
        if ((past || origin + top >= bottom) && writing.delete(item.id)) {
          for (const text of textBlocks[index])
            text.dataset.typewriting = "shown";
        }
        // Keep the sequence running while the date is still partly visible.
        const shouldPlay = wasPlaying
          ? origin + top < bottom
          : origin + y <= bottom - 1;
        if (shouldPlay === wasPlaying) return;

        const state = shouldPlay ? "playing" : "pending";
        item.dataset.experienceSequence = state;
        if (shouldPlay) {
          playing.add(item.id);
          if (!written.has(item.id)) {
            for (const text of textBlocks[index])
              text.dataset.typewriting = past ? "shown" : "playing";
            written.add(item.id);
            if (!past) writing.add(item.id);
          }
        } else {
          playing.delete(item.id);
        }
        changed = true;
      });
      if (changed) setDrawnBranches(new Set(playing));
    }

    function scheduleReveal() {
      if (revealFrame === undefined) {
        revealFrame = requestAnimationFrame(revealReachedDates);
      }
    }

    function clearSequence(preserveWriting = false) {
      items.forEach((item, index) => {
        delete item.dataset.experienceSequence;
        if (preserveWriting && written.has(item.id)) return;
        for (const text of textBlocks[index]) delete text.dataset.typewriting;
      });
    }

    function updateLayout() {
      if (desktop.matches) {
        for (const item of items) item.dataset.experienceSequence = "pending";
        items.forEach((item, index) => {
          if (written.has(item.id)) return;
          for (const text of textBlocks[index])
            text.dataset.typewriting = "pending";
        });
      } else {
        clearSequence(true);
        playing.clear();
        setDrawnBranches(new Set());
      }
      schedule();
    }

    desktop.addEventListener("change", updateLayout);
    scrollTarget.addEventListener("scroll", scheduleReveal, { passive: true });
    window.addEventListener("resize", scheduleReveal);
    updateLayout();

    return () => {
      observer.disconnect();
      desktop.removeEventListener("change", updateLayout);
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
      className="experience-timeline pointer-events-none hidden md:block absolute inset-0 w-full overflow-visible"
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
