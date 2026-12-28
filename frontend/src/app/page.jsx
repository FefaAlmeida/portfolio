import { Suspense } from "react";
import DevContentRefresh from "@/components/dev-content-refresh";
import Experiencias from "@/components/experiencia";
import Header from "@/components/header";
import Hero from "@/components/hero";
import { Contact, Education, Skills } from "@/components/portfolio/career";
import RoomBackground from "@/components/portfolio/room-background";
import Premios from "@/components/premios";
import Projects, { ProjectCards } from "@/components/projects";
import About from "@/components/sobreMim";
import defaults from "@/i18n/default-site.json";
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
  const projects = publicContent("projetos", locale).catch(() => null);
  const experiences = publicContent("experiencias", locale).catch(() => null);
  const readiness =
    locale === "en-US" ? englishReadiness().catch(() => null) : null;
  const lists = Promise.all([projects, experiences, readiness]);
  const [site, awards] = await Promise.all([
    publicContent("site", locale).catch(() => null),
    publicContent("premios", locale).catch(() => []),
  ]);
  const usesPublishedContent = Boolean(publicContentOrigin());
  const profile = {
    ...defaults[locale],
    ...site,
    projectsIntro:
      !site?.projectsIntro ||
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
  return (
    <>
      {process.env.NODE_ENV === "development" && !usesPublishedContent && (
        <DevContentRefresh />
      )}
      <Header
        locale={locale}
        name={profile.introName}
        showAwards={awards.length > 0}
      />
      <a
        href="#conteudo"
        className="sr-only fixed top-3 left-3 z-[60] rounded-md bg-primary p-3 text-primary-foreground focus:not-sr-only"
      >
        {m.skipContent}
      </a>
      <main id="conteudo" tabIndex={-1}>
        <Hero
          locale={locale}
          content={profile}
          contactDefaults={contactDefaults}
        />
        <About locale={locale} content={profile} />
        <Suspense fallback={null}>
          <PortfolioAvailability
            lists={lists}
            locale={locale}
            siteUnavailable={!site}
          />
        </Suspense>
        <div className="projects-experiences relative isolate bg-background">
          <RoomBackground />
          <Projects locale={locale} content={profile}>
            <Suspense fallback={null}>
              <PublishedProjects projects={projects} locale={locale} />
            </Suspense>
          </Projects>
          <Suspense fallback={null}>
            <PublishedExperiences experiences={experiences} profile={profile} />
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

async function PortfolioAvailability({ lists, locale, siteUnavailable }) {
  const [projects, experiences, readiness] = await lists;
  const unavailable = siteUnavailable || !projects || !experiences;
  if (!unavailable && readiness?.ready !== false) return null;
  return (
    <output className="block p-6 text-center">
      {unavailable
        ? t(locale).unavailable
        : "English translations are in progress. Select PT in the navigation to see all projects and experiences."}
    </output>
  );
}

async function PublishedProjects({ projects, locale }) {
  return (
    <ProjectCards projects={(await projects) ?? undefined} locale={locale} />
  );
}

async function PublishedExperiences({ experiences, profile }) {
  return (
    <Experiencias
      experiencias={(await experiences) ?? []}
      showBackground={false}
      intro={profile.experienceIntro}
      mediaBase={profile.mediaBase}
    />
  );
}
