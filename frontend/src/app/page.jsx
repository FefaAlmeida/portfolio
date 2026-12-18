import DevContentRefresh from "@/components/dev-content-refresh";
import Experiencias from "@/components/experiencia";
import Header from "@/components/header";
import Hero from "@/components/hero";
import { Contact, Education, Skills } from "@/components/portfolio/career";
import RoomBackground from "@/components/portfolio/room-background";
import Projects from "@/components/projects";
import About from "@/components/sobreMim";
import defaults from "@/i18n/default-site.json";
import { t } from "@/i18n/messages";
import { publicContent } from "@/lib/api";
import { configuredContact } from "@/lib/contact";

export const dynamic = "force-dynamic";
export const metadata = {
  alternates: { canonical: "/", languages: { "pt-BR": "/", "en-US": "/en" } },
};

export default async function Home({ locale = "pt-BR" }) {
  const m = t(locale);
  const [projects, experiences, site, englishReadiness] =
    await Promise.allSettled([
      publicContent("projetos", locale),
      publicContent("experiencias", locale),
      publicContent("site", locale),
      locale === "en-US" ? publicContent("i18n/ready", locale) : null,
    ]);
  const listsUnavailable =
    projects.status === "rejected" || experiences.status === "rejected";
  const translationsPending =
    listsUnavailable &&
    englishReadiness.status === "fulfilled" &&
    englishReadiness.value?.ready === false;
  const unavailable = site.status === "rejected" || listsUnavailable;
  const profile = {
    ...defaults[locale],
    ...(site.status === "fulfilled" ? site.value : null),
  };
  return (
    <>
      {process.env.NODE_ENV === "development" && <DevContentRefresh />}
      <Header locale={locale} />
      <a
        href="#conteudo"
        className="sr-only fixed top-3 left-3 z-[60] rounded-md bg-primary p-3 text-primary-foreground focus:not-sr-only"
      >
        {m.skipContent}
      </a>
      <main id="conteudo" tabIndex={-1}>
        <Hero locale={locale} content={profile} />
        <About locale={locale} content={profile} />
        {unavailable && (
          <output className="block p-6 text-center">
            {translationsPending
              ? "English translations are in progress. Select PT in the navigation to see all projects and experiences."
              : m.unavailable}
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
