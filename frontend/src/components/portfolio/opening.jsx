"use client";

import { useEffect, useId, useRef } from "react";
import styles from "./opening.module.css";

const openingAttribute = "data-play-portfolio-opening";
const monogram = "/portfolio-monogram.svg#monogram";

function dismissOpening() {
  document.documentElement.removeAttribute(openingAttribute);
}

export default function PortfolioOpening() {
  const mask = useId();
  const openingRef = useRef(null);

  useEffect(() => {
    if (!document.documentElement.hasAttribute(openingAttribute)) return;
    // The CSS animation can finish before React attaches onAnimationEnd.
    if (getComputedStyle(openingRef.current).visibility === "hidden") {
      dismissOpening();
      return;
    }
    function dismissOnKey(event) {
      if (event.key === "Escape" || event.key === "Tab") dismissOpening();
    }
    window.addEventListener("keydown", dismissOnKey);
    window.addEventListener("pointerdown", dismissOpening, { once: true });
    return () => {
      window.removeEventListener("keydown", dismissOnKey);
      window.removeEventListener("pointerdown", dismissOpening);
    };
  }, []);

  return (
    <div
      ref={openingRef}
      data-portfolio-opening=""
      className={styles.opening}
      aria-hidden="true"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) dismissOpening();
      }}
    >
      <svg viewBox="0 0 64 64" className={styles.mark} aria-hidden="true">
        <defs>
          <mask id={mask}>
            {/* The pen paths expose the monogram's contour in writing order. */}
            <path
              className={styles.flourish}
              d="M29.9 26.1C29.8 29.7 27.2 32.2 23.8 31.9C19.3 31.6 17.8 27.9 19.3 24.1C21.2 19 26.9 17 32 17C39.5 17 47.5 20.5 53.4 19.2Q56.3 18.8 55.4 17"
              pathLength="1"
              strokeWidth="3.8"
            />
            <path
              className={styles.stem}
              d="M45.4 15.8C41.7 16.2 40.8 23 38.8 30.2C37.1 35.7 36.2 39.9 31.6 43.7C27.9 46.8 21.9 48.6 17.5 47.7C11 46.7 8.3 43 8.9 37.8Q9.2 33.7 12.8 31.4"
              pathLength="1"
              strokeWidth="4.7"
            />
            <path
              className={styles.bar}
              d="M29 34Q30.1 30.8 34.4 30.4Q38.6 30.4 46.1 29.4"
              pathLength="1"
              strokeWidth="3.4"
            />
          </mask>
        </defs>
        <use
          href={monogram}
          className={styles.outline}
          fill="none"
          strokeWidth=".65"
          mask={`url(#${mask})`}
        />
        <use href={monogram} className={styles.ink} />
      </svg>
    </div>
  );
}
