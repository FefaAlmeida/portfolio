import { Suspense } from "react";
import DevContentRefresh from "@/components/dev-content-refresh";
import Experiencias from "@/components/experiencia";
import ExperienceIntro from "@/components/experiencia/intro";
import Header from "@/components/header";
import Hero from "@/components/hero";
import { Contact, Education, Skills } from "@/components/portfolio/career";
import PortfolioPanelScroll from "@/components/portfolio/panel-scroll";
import RoomBackground from "@/components/portfolio/room-background";
import { Container, Section } from "@/components/portfolio/section";
import Premios from "@/components/premios";
import { ProjectsPanel, PublicProjectCards } from "@/components/projects";
import About, { aboutParagraphs } from "@/components/sobreMim";
import defaults from "@/i18n/default-site.json";
import { formatMessage } from "@/i18n/format";
import { t } from "@/i18n/messages";
import {
  englishReadiness,
  publicContent,
  publicContentOrigin,
  publicMediaBase,
} from "@/lib/api";
import { configuredContact } from "@/lib/contact";

const previousPublishedProjectsIntro = {
  "pt-BR":
    "Levo essa curiosidade para os meus projetos. Antes de pensar no que construir, procuro entender quem vai usar e o que posso facilitar no dia a dia dessas pessoas. Ao construir um projeto, procuro compreender o problema desde a sua origem e dar a cada decisão um propósito dentro do conjunto.",
  "en-US":
    "I bring that same curiosity to my projects. Before deciding what to build, I try to understand who will use it and what could make their day a little easier. When building a project, I try to understand the problem at its source and give each decision a purpose within the project as a whole.",
};

const previousPublishedExperienceIntro = {
  "pt-BR":
    "A mesma vontade de resolver problemas que me levou à tecnologia também aparece no modo como escrevo, ensino e organizo projetos com outras pessoas.",
  "en-US":
    "The same drive to solve problems that drew me to technology also shapes how I write, teach, and organize projects with others.",
};

export const dynamic = "force-dynamic";
export const metadata = {
  alternates: { canonical: "/", languages: { "pt-BR": "/", "en-US": "/en" } },
};

export default async function Home({ locale = "pt-BR" }) {
  const m = t(locale);
  const lists = Promise.allSettled([
    publicContent("projetos", locale),
    publicContent("experiencias", locale),
    locale === "en-US" ? englishReadiness() : null,
  ]);
  const [site, awards] = await Promise.all([
    publicContent("site", locale).catch(() => null),
    publicContent("premios", locale).catch(() => []),
  ]);
  const usesPublishedContent = Boolean(publicContentOrigin());
  const profile = {
    ...defaults[locale],
    ...site,
    projectsIntro:
      site?.projectsIntro == null ||
      site.projectsIntro === previousPublishedProjectsIntro[locale]
        ? defaults[locale].projectsIntro
        : site.projectsIntro,
    experienceIntro:
      !site?.experienceIntro ||
      site.experienceIntro === previousPublishedExperienceIntro[locale]
        ? defaults[locale].experienceIntro
        : site.experienceIntro,
    mediaBase: usesPublishedContent ? publicMediaBase : undefined,
  };
  const contactDefaults = configuredContact();
  const hasStory = aboutParagraphs(profile).length > 0;
  const projectsIntro = profile.projectsIntro?.trim();
  const projectsTitle = profile.projectsTitle ?? defaults[locale].projectsTitle;
  return (
    <>
      {process.env.NODE_ENV === "development" && !usesPublishedContent && (
        <DevContentRefresh />
      )}
      <Header
        locale={locale}
        name={profile.introName}
        showAbout={hasStory}
        showAwards={awards.length > 0}
      />
      <a
        href="#conteudo"
        className="sr-only fixed top-3 left-3 z-[60] rounded-md bg-primary p-3 text-primary-foreground focus:not-sr-only"
      >
        {m.skipContent}
      </a>
      <main id="conteudo" tabIndex={-1}>
        <PortfolioPanelScroll />
        <Hero
          locale={locale}
          content={profile}
          contactDefaults={contactDefaults}
        />
        <About
          locale={locale}
          content={profile}
          publicPanel
          projectsInvitation={
            projectsIntro
              ? { title: projectsTitle, intro: projectsIntro }
              : undefined
          }
        />
        <div className="projects-experiences relative isolate bg-background">
          <RoomBackground />
          <ProjectsPanel
            title={projectsTitle}
            intro={!hasStory && projectsIntro}
          >
            <Suspense
              fallback={
                <output className="block p-6 text-center">
                  {formatMessage(locale, "Carregando itens publicados…")}
                </output>
              }
            >
              <PortfolioProjects
                lists={lists}
                locale={locale}
                siteUnavailable={!site}
              />
            </Suspense>
          </ProjectsPanel>
          <Section
            id="introducao-experiencia"
            className="experience-intro-panel"
            aria-labelledby="experience-intro-title"
            bubbles={false}
          >
            <Container>
              <ExperienceIntro
                id="experience-intro-title"
                locale={locale}
                text={profile.experienceIntro}
              />
            </Container>
          </Section>
          <Suspense fallback={null}>
            <PortfolioExperiences lists={lists} profile={profile} />
          </Suspense>
        </div>
        <Premios
          premiosData={awards}
          locale={locale}
          intro={profile.awardsIntro}
        />
        <Skills locale={locale} content={profile} />
        <Education locale={locale} content={profile} />
        <Contact
          locale={locale}
          content={profile}
          contactDefaults={contactDefaults}
        />
      </main>
    </>
  );
}

async function PortfolioProjects({ lists, locale, siteUnavailable }) {
  const [projects, experiences, readiness] = await lists;
  const unavailable =
    siteUnavailable ||
    projects.status === "rejected" ||
    experiences.status === "rejected";
  const translationsPending =
    readiness.status === "fulfilled" && readiness.value?.ready === false;
  return (
    <>
      {(unavailable || translationsPending) && (
        <output className="block px-2 py-1 text-center text-sm">
          {unavailable
            ? t(locale).unavailable
            : "English translations are in progress. Select PT in the navigation to see all projects and experiences."}
        </output>
      )}
      <PublicProjectCards
        projects={projects.status === "fulfilled" ? projects.value : []}
        locale={locale}
      />
    </>
  );
}

async function PortfolioExperiences({ lists, profile }) {
  const [, experiences] = await lists;
  return (
    <Experiencias
      experiencias={experiences.status === "fulfilled" ? experiences.value : []}
      showBackground={false}
      showIntro={false}
      mediaBase={profile.mediaBase}
    />
  );
}
