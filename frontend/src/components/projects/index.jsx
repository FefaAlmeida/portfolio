"use client";

import { useId } from "react";
import ArticlePreviewCard from "@/components/card";
import { Container, Section } from "@/components/portfolio/section";
import { useSectionReveal } from "@/components/portfolio/section-reveal";
import TypewrittenText from "@/components/portfolio/typewritten-text";
import defaults from "@/i18n/default-site.json";

const invitation = /^(Confira|Explore)\b/i;

function markInvitation(part) {
  return invitation.test(part) ? <span data-projects-invitation="" /> : null;
}

export default function Projects({
  projects,
  locale = "pt-BR",
  content = defaults[locale],
  children,
}) {
  const titleId = useId();
  const intro = content.projectsIntro ?? defaults[locale].projectsIntro;

  return (
    <Section
      id="projetos"
      className="projects-section pt-4 pb-6 md:pt-6"
      bubbles={false}
      aria-labelledby={titleId}
    >
      <Container>
        <h2 id={titleId} className="sr-only">
          {content.projectsTitle ?? defaults[locale].projectsTitle}
        </h2>
        <TypewrittenText
          key={intro}
          as="p"
          data-projects-intro=""
          emphasis={
            /((?<=\n)(?:Confira|Explore)\b[^\n]*|tecnologia|ideias|porquê|technology|ideas|why)/i
          }
          decorateEmphasis={markInvitation}
          revealOnScroll
          trackCompletion
          text={intro}
        />
        {children ?? (
          <ProjectCards projects={projects} locale={locale} intro={intro} />
        )}
      </Container>
    </Section>
  );
}

const emptyProjects = [];

export function ProjectCards({ projects = emptyProjects, locale, intro }) {
  const gridRef = useSectionReveal(projects, {
    introText: intro,
    typingSelector: '[data-projects-intro] [aria-hidden="true"]',
  });

  return (
    <div
      ref={gridRef}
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
  );
}
