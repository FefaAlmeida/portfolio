"use client";

import { useId } from "react";
import ArticlePreviewCard from "@/components/card";
import {
  Container,
  Section,
  SectionHeading,
} from "@/components/portfolio/section";
import {
  SectionRevealIntro,
  useSectionReveal,
} from "@/components/portfolio/section-reveal";
import defaults from "@/i18n/default-site.json";

export default function Projects({
  projects = [],
  locale = "pt-BR",
  content = defaults[locale],
}) {
  const id = useId();
  const sectionRef = useSectionReveal(
    projects,
    content.projectsTitle,
    content.projectsIntro,
  );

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
          description={<SectionRevealIntro text={content.projectsIntro} />}
          animated
          className="section-reveal-heading mb-7 pb-6 [&>p]:text-justify md:mb-10 md:pb-8 lg:pb-0 lg:[&>p]:max-w-none"
        />
        <div
          className={`grid gap-5 md:gap-7 ${projects.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}
        >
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
