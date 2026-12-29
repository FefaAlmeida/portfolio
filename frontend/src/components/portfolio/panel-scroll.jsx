"use client";

import { useEffect } from "react";

const sectionSelector =
  ":scope > section, :scope > .projects-experiences > section";
const panelIds = new Set([
  "inicio",
  "sobre",
  "projetos",
  "introducao-experiencia",
  "premios",
  "competencias",
  "educacao",
]);
const gesturePause = 135;
const gestureLimit = 390;
const swipeThreshold = 28;
const edgeTolerance = 2;

export function wheelGesture() {
  let lastDirection;
  let lastTime = -Infinity;
  let gestureStart = -Infinity;
  return {
    remember(event, direction) {
      lastDirection = direction;
      lastTime = event.timeStamp;
      gestureStart = event.timeStamp;
    },
    consumeTail(event, direction) {
      if (
        lastDirection !== direction ||
        event.timeStamp - lastTime >= gesturePause ||
        event.timeStamp - gestureStart >= gestureLimit
      )
        return false;
      event.preventDefault();
      lastTime = event.timeStamp;
      return true;
    },
  };
}

export const portfolioWheel = wheelGesture();

function panelBounds(main) {
  const root = document.documentElement;
  const scrollTop = window.scrollY;
  const maxScroll = root.scrollHeight - root.clientHeight;
  const inset = Number.parseFloat(getComputedStyle(root).scrollPaddingTop);
  const visibleHeight = root.clientHeight - inset;
  const topOf = (element) =>
    element &&
    Math.min(
      maxScroll,
      Math.max(0, element.getBoundingClientRect().top + scrollTop - inset),
    );

  const sections = Array.from(main.querySelectorAll(sectionSelector));
  return sections.flatMap((panel, index) => {
    if (!panelIds.has(panel.id)) return [];
    const start = topOf(panel);
    const previous = sections[index - 1];
    const next = sections[index + 1];
    return [
      {
        start,
        end: Math.min(
          maxScroll,
          Math.max(
            start,
            panel.getBoundingClientRect().bottom +
              scrollTop -
              root.clientHeight,
          ),
        ),
        previousEnd: Math.max(topOf(previous) ?? 0, start - visibleHeight),
        next: topOf(next) ?? null,
        freeAfter: next?.id === "contato",
        panel,
      },
    ];
  });
}

function panelDestination(bounds, direction, distance) {
  const scrollTop = window.scrollY;

  for (const { start, end, previousEnd, next, freeAfter } of direction > 0
    ? bounds
    : bounds.toReversed()) {
    if (direction > 0 && scrollTop <= end + edgeTolerance) {
      if (scrollTop < start - edgeTolerance) {
        if (
          scrollTop >= previousEnd - edgeTolerance ||
          scrollTop + distance >= start
        ) {
          return { top: start, transition: true };
        }
      } else if (freeAfter) {
        return;
      } else if (scrollTop >= end - edgeTolerance) {
        return next === null ? undefined : { top: next, transition: true };
      } else if (scrollTop + distance >= end) {
        return { top: end };
      }
      return;
    }

    if (direction < 0 && scrollTop >= start - edgeTolerance) {
      if (scrollTop > end + edgeTolerance) {
        if (freeAfter) return;
        if (
          (next !== null && scrollTop <= next + edgeTolerance) ||
          scrollTop - distance <= end
        ) {
          return { top: end, transition: true };
        }
      } else if (scrollTop <= start + edgeTolerance) {
        return previousEnd < start
          ? { top: previousEnd, transition: true }
          : undefined;
      } else if (scrollTop - distance <= start) {
        return { top: start };
      }
      return;
    }
  }
}

export function portfolioScrollBlocked(main) {
  return (
    main?.inert ||
    document.querySelector('[role="dialog"][data-state="open"], dialog[open]')
  );
}

export function canScroll(element, direction) {
  return direction < 0
    ? element.scrollTop > 1
    : element.scrollTop + element.clientHeight < element.scrollHeight - 1;
}

export function keepsOwnScroll(target, boundary, direction) {
  for (
    let element = target;
    element instanceof Element && element !== boundary;
    element = element.parentElement
  ) {
    if (
      /^(auto|scroll)$/.test(getComputedStyle(element).overflowY) &&
      canScroll(element, direction)
    )
      return true;
  }
  return false;
}

export function scrollKeyDirection(event) {
  if (
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.target.closest?.(
      "input, textarea, select, [contenteditable], [role='slider']",
    ) ||
    (event.key === " " &&
      event.target.closest?.("button, a, summary, [role='button']"))
  )
    return 0;

  return (
    { ArrowDown: 1, ArrowUp: -1, PageDown: 1, PageUp: -1 }[event.key] ??
    (event.key === " " ? (event.shiftKey ? -1 : 1) : 0)
  );
}

export default function PortfolioPanelScroll() {
  useEffect(() => {
    const main = document.getElementById("conteudo");
    if (!main) return;
    const root = document.documentElement;
    // The browser may defer the initial fragment scroll until streamed content loads.
    if (window.location.hash === "#projetos" && window.scrollY === 0) {
      main.querySelector("#projetos")?.scrollIntoView({
        block: "start",
        behavior: "instant",
      });
    }

    let touch;
    let scrollTransition;
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

    function finishTransition() {
      clearTimeout(scrollTransition?.timeout);
      scrollTransition = undefined;
      delete root.dataset.portfolioScrolling;
    }

    function settleTransition() {
      if (
        scrollTransition &&
        Math.abs(window.scrollY - scrollTransition.to) <= edgeTolerance
      ) {
        finishTransition();
      }
    }

    function jump({ top, transition }) {
      finishTransition();
      const from = window.scrollY;
      if (
        !transition ||
        reducedMotion.matches ||
        Math.abs(top - from) <= edgeTolerance
      ) {
        window.scrollTo({ top, behavior: "instant" });
        return;
      }
      root.dataset.portfolioScrolling = "";
      scrollTransition = {
        from,
        to: top,
        timeout: setTimeout(finishTransition, 750),
      };
      window.scrollTo({ top, behavior: "smooth" });
    }

    function reverseTransition(direction) {
      if (direction === Math.sign(scrollTransition.to - scrollTransition.from))
        return;
      jump({ top: scrollTransition.from, transition: true });
    }

    function wheel(event) {
      if (
        !event.cancelable ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.shiftKey ||
        Math.abs(event.deltaY) <= Math.abs(event.deltaX)
      )
        return;
      const direction = Math.sign(event.deltaY);
      if (portfolioScrollBlocked(main)) return;
      if (scrollTransition !== undefined) {
        if (!portfolioWheel.consumeTail(event, direction)) {
          event.preventDefault();
          if (Math.abs(event.deltaY) >= 20) reverseTransition(direction);
        }
        return;
      }
      if (
        portfolioWheel.consumeTail(event, direction) ||
        keepsOwnScroll(event.target, main, direction)
      )
        return;

      const units = [1, 16, document.documentElement.clientHeight];
      const distance = Math.abs(event.deltaY) * (units[event.deltaMode] ?? 1);
      const destination = panelDestination(
        panelBounds(main),
        direction,
        distance,
      );
      if (destination === undefined) return;

      event.preventDefault();
      portfolioWheel.remember(event, direction);
      jump(destination);
    }

    function touchStart(event) {
      touch =
        event.touches.length === 1
          ? {
              x: event.touches[0].clientX,
              y: event.touches[0].clientY,
              top: window.scrollY,
              handled: scrollTransition !== undefined,
            }
          : undefined;
    }

    function touchMove(event) {
      if (
        !touch ||
        !event.cancelable ||
        event.defaultPrevented ||
        event.touches.length !== 1
      )
        return;
      const finger = event.touches[0];
      const dy = touch.y - finger.clientY;
      if (Math.abs(dy) <= Math.abs(touch.x - finger.clientX)) {
        if (Math.abs(touch.x - finger.clientX) >= 8) touch = undefined;
        return;
      }
      const direction = Math.sign(dy);
      if (portfolioScrollBlocked(main)) return;
      if (touch.handled || scrollTransition !== undefined) {
        event.preventDefault();
        touch.handled = true;
        return;
      }
      if (keepsOwnScroll(event.target, main, direction)) {
        touch = undefined;
        return;
      }
      const bounds = panelBounds(main);
      const current = bounds.find(({ start, end, freeAfter }) =>
        direction > 0
          ? !freeAfter &&
            touch.top >= start - edgeTolerance &&
            touch.top < end - edgeTolerance
          : touch.top <= end + edgeTolerance &&
            touch.top > start + edgeTolerance,
      );
      if (current) {
        event.preventDefault();
        jump({
          top: Math.min(current.end, Math.max(current.start, touch.top + dy)),
        });
        return;
      }

      const destination = panelDestination(bounds, direction, Math.abs(dy));
      if (destination === undefined) {
        if (Math.abs(dy) >= 8) touch = undefined;
        return;
      }

      event.preventDefault();
      if (Math.abs(dy) >= swipeThreshold) {
        touch.handled = true;
        jump(destination);
      }
    }

    function touchEnd() {
      touch = undefined;
    }

    function keyDown(event) {
      const direction = scrollKeyDirection(event);
      if (!direction || portfolioScrollBlocked(main)) return;
      if (scrollTransition !== undefined) {
        event.preventDefault();
        if (!event.repeat) reverseTransition(direction);
        return;
      }
      const distance = event.key.startsWith("Arrow")
        ? 40
        : root.clientHeight * 0.85;
      const bounds = panelBounds(main);
      const scrollPanel = bounds.find(
        ({ panel, start }) =>
          panel.matches(
            ".projects-panel, .experience-intro-panel, .awards-section",
          ) && Math.abs(window.scrollY - start) <= edgeTolerance,
      )?.panel;
      if (scrollPanel && canScroll(scrollPanel, direction)) {
        event.preventDefault();
        scrollPanel.scrollBy({
          top: direction * distance,
          behavior: "instant",
        });
        return;
      }

      if (keepsOwnScroll(event.target, main, direction)) return;

      const destination = panelDestination(bounds, direction, distance);
      if (destination === undefined) return;
      event.preventDefault();
      if (!event.repeat) jump(destination);
    }

    function anchorClick(event) {
      if (event.target.closest?.('a[href^="#"]')) finishTransition();
    }

    document.addEventListener("scrollend", settleTransition);
    window.addEventListener("hashchange", finishTransition);
    window.addEventListener("click", anchorClick, true);
    window.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("touchstart", touchStart, { passive: true });
    window.addEventListener("touchmove", touchMove, { passive: false });
    window.addEventListener("touchend", touchEnd);
    window.addEventListener("touchcancel", touchEnd);
    window.addEventListener("keydown", keyDown);
    return () => {
      finishTransition();
      document.removeEventListener("scrollend", settleTransition);
      window.removeEventListener("hashchange", finishTransition);
      window.removeEventListener("click", anchorClick, true);
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("touchstart", touchStart);
      window.removeEventListener("touchmove", touchMove);
      window.removeEventListener("touchend", touchEnd);
      window.removeEventListener("touchcancel", touchEnd);
      window.removeEventListener("keydown", keyDown);
    };
  }, []);

  return null;
}
