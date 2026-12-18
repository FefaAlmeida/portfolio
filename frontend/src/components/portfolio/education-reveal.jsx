"use client";

import { useEffect, useRef } from "react";

export default function EducationReveal({ children, className }) {
  const contentRef = useRef(null);

  useEffect(() => {
    if (typeof IntersectionObserver !== "function") return;

    const blocks = contentRef.current.querySelectorAll(
      "[data-education-reveal]",
    );
    const threshold = 0.15;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { intersectionRatio, target } of entries) {
          if (intersectionRatio < threshold) continue;

          target.dataset.educationReveal = "visible";
          target.dataset.typewriting = "playing";
          observer.unobserve(target);
        }
      },
      { threshold },
    );

    for (const block of blocks) {
      block.dataset.educationReveal = "pending";
      block.dataset.typewriting = "pending";
      observer.observe(block);
    }

    return () => {
      observer.disconnect();
      for (const block of blocks) {
        block.dataset.educationReveal = "";
        delete block.dataset.typewriting;
      }
    };
  }, []);

  return (
    <div ref={contentRef} className={className}>
      {children}
    </div>
  );
}
