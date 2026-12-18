"use client";

import { useEffect, useId, useRef } from "react";
import ArticlePreviewCard from "@/components/card";
import {
  Container,
  Section,
  SectionHeading,
} from "@/components/portfolio/section";
import defaults from "@/i18n/default-site.json";

const cardRevealThreshold = 0.15;

export default function Projects({
  projects = [],
  locale = "pt-BR",
  content = defaults[locale],
}) {
  const id = useId();
  const sectionRef = useRef(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: A new project list can replace the observed card elements.
  useEffect(() => {
    if (typeof IntersectionObserver !== "function") return;

    const section = sectionRef.current;
    const title = section.querySelector(".projects-heading > h2");
    const intro = section.querySelector(".projects-intro");
    const cards = section.querySelectorAll(".work-card");
    const targets = [title, intro, ...cards];
    const lastTitleLetter = title.lastElementChild?.lastElementChild;

    function finishTitle({ animationName, target }) {
      if (
        animationName === "projects-fade-in" &&
        target === lastTitleLetter &&
        title.dataset.reveal === "playing"
      ) {
        intro.dataset.reveal = "playing";
      }
    }

    lastTitleLetter?.addEventListener("animationend", finishTitle);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const { target, isIntersecting, boundingClientRect, rootBounds } =
            entry;
          if (target === section) {
            // Replay the entrance after the visitor has gone back above the section.
            if (
              !isIntersecting &&
              rootBounds &&
              boundingClientRect.top >= rootBounds.bottom
            ) {
              for (const element of targets) {
                element.dataset.reveal = "pending";
                observer.observe(element);
              }
            }
            continue;
          }
          if (!isIntersecting) continue;

          if (target === title || target === intro) {
            title.dataset.reveal = "playing";
            if (!lastTitleLetter) intro.dataset.reveal = "playing";
          } else {
            if (entry.intersectionRatio < cardRevealThreshold) continue;
            target.dataset.reveal = "playing";
          }
          observer.unobserve(target);
        }
      },
      { threshold: [0, cardRevealThreshold] },
    );

    for (const element of targets) {
      element.dataset.reveal ??= "pending";
      if (element.dataset.reveal === "pending") observer.observe(element);
    }
    observer.observe(section);
    return () => {
      lastTitleLetter?.removeEventListener("animationend", finishTitle);
      observer.disconnect();
    };
  }, [projects, content.projectsTitle, content.projectsIntro]);

  return (
    <Section
      ref={sectionRef}
      id="projetos"
      className="projects-section pt-14 pb-6 md:pt-24"
      bubbles={false}
      aria-labelledby={`projects-title-${id}`}
    >
      <Container>
        <SectionHeading
          id={`projects-title-${id}`}
          title={content.projectsTitle}
          description={
            <>
              <span className="sr-only">{content.projectsIntro}</span>
              <span className="projects-intro block" aria-hidden="true">
                {Array.from(
                  content.projectsIntro.normalize("NFC"),
                  (character, index) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: Animation delays identify characters by position.
                    <span key={index} style={{ "--character-index": index }}>
                      {character}
                    </span>
                  ),
                )}
              </span>
            </>
          }
          animated
          className="projects-heading mb-7 pb-6 md:mb-10 md:pb-8"
        />
        <div className="grid gap-5 sm:grid-cols-2 md:gap-7">
          {projects.map((project) => (
            <ArticlePreviewCard
              key={project.id}
              projeto={project}
              locale={locale}
            />
          ))}
        </div>
      </Container>
    </Section>
  );
}
