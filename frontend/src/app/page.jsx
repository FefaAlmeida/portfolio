import { Suspense } from "react";
import DevContentRefresh from "@/components/dev-content-refresh";
import Experiencias from "@/components/experiencia";
import Header from "@/components/header";
import Hero from "@/components/hero";
import { Contact, Education, Skills } from "@/components/portfolio/career";
import RoomBackground from "@/components/portfolio/room-background";
import Premios from "@/components/premios";
import Projects from "@/components/projects";
import About from "@/components/sobreMim";
import defaults from "@/i18n/default-site.json";
import { t } from "@/i18n/messages";
import { englishReadiness, publicContent } from "@/lib/api";
import { configuredContact } from "@/lib/contact";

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
  const profile = {
    ...defaults[locale],
    ...site,
  };
  return (
    <>
      {process.env.NODE_ENV === "development" && <DevContentRefresh />}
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
        <Hero locale={locale} content={profile} />
        <About locale={locale} content={profile} />
        <Suspense fallback={null}>
          <PortfolioLists
            lists={lists}
            locale={locale}
            profile={profile}
            siteUnavailable={!site}
          />
        </Suspense>
        <Premios premiosData={awards} locale={locale} />
        <Skills locale={locale} content={profile} />
        <Education locale={locale} content={profile} />
        <Contact
          locale={locale}
          content={profile}
          contactDefaults={configuredContact()}
        />
      </main>
    </>
  );
}

async function PortfolioLists({ lists, locale, profile, siteUnavailable }) {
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
        <output className="block p-6 text-center">
          {unavailable
            ? t(locale).unavailable
            : "English translations are in progress. Select PT in the navigation to see all projects and experiences."}
        </output>
      )}
      <div className="projects-experiences relative isolate bg-background">
        <RoomBackground />
        <Projects
          projects={projects.status === "fulfilled" ? projects.value : []}
          locale={locale}
          content={profile}
        />
        <Experiencias
          experiencias={
            experiences.status === "fulfilled" ? experiences.value : []
          }
          showBackground={false}
          intro={profile.experienceIntro}
        />
      </div>
    </>
  );
}
