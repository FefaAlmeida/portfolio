"use client";

import { useId } from "react";
import ArticlePreviewCard from "@/components/card";
import { Container, Section } from "@/components/portfolio/section";
import { useSectionReveal } from "@/components/portfolio/section-reveal";
import defaults from "@/i18n/default-site.json";

import ProjectsInvitation from "./invitation";

function ProjectGrid({ projects, locale, panel = false, ref }) {
  return (
    <div
      ref={ref}
      className={
        panel
          ? "projects-panel-grid grid"
          : `grid gap-5 md:gap-7 ${projects.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`
      }
    >
      {projects.map((project) => (
        <ArticlePreviewCard
          key={project.id}
          projeto={project}
          locale={locale}
        />
      ))}
    </div>
  );
}

export function PublicProjectCards({ projects, locale }) {
  const ref = useSectionReveal(projects, undefined, {
    sequenceProjects: true,
  });
  return <ProjectGrid ref={ref} projects={projects} locale={locale} panel />;
}

export function ProjectsPanel({ title, intro, children }) {
  const titleId = useId();
  return (
    <Section
      id="projetos"
      className="projects-section projects-panel"
      bubbles={false}
      aria-labelledby={titleId}
    >
      <Container>
        <h2 id={titleId} className="sr-only">
          {title}
        </h2>
        {intro && <ProjectsInvitation intro={intro} />}
        {children}
      </Container>
    </Section>
  );
}

export default function Projects({
  projects = [],
  locale = "pt-BR",
  content = defaults[locale],
}) {
  const titleId = useId();
  const intro = content.projectsIntro ?? defaults[locale].projectsIntro;
  const sectionRef = useSectionReveal(projects, intro, {
    typingSelector: '[data-projects-intro] [aria-hidden="true"]',
  });

  return (
    <Section
      ref={sectionRef}
      id="projetos"
      className="projects-section pt-4 pb-6 md:pt-6"
      bubbles={false}
      aria-labelledby={titleId}
    >
      <Container>
        <h2 id={titleId} className="sr-only">
          {content.projectsTitle ?? defaults[locale].projectsTitle}
        </h2>
        <ProjectsInvitation key={intro} intro={intro} />
        <ProjectGrid projects={projects} locale={locale} />
      </Container>
    </Section>
  );
}
