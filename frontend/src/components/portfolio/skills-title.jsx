"use client";

import { useEffect, useRef } from "react";
import styles from "./skills-title.module.css";
import { TypewritingLetters } from "./typewritten-text";

export default function SkillsTitle({ children }) {
  const titleRef = useRef(null);
  const letters = Array.from(children);

  useEffect(() => {
    if (typeof IntersectionObserver !== "function") return;

    const title = titleRef.current;
    const section = title.closest(`.${styles.section}`);
    title.dataset.typewriting = "pending";

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        title.dataset.typewriting = "playing";
        observer.disconnect();
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(section ?? title);
    return () => {
      observer.disconnect();
      delete title.dataset.typewriting;
    };
  }, []);

  return (
    <span ref={titleRef} className={styles.title}>
      <TypewritingLetters letters={letters} />
      <span className={styles.underline} aria-hidden="true" />
    </span>
  );
}
