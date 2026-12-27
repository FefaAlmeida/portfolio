import { ArrowDown, Download } from "lucide-react";
import { Container, Section } from "@/components/portfolio/section";
import RichText from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import defaults from "@/i18n/default-site.json";
import { formatMessage } from "@/i18n/format";
import { resumeUrl } from "@/lib/resume";
import HeroAvatar from "./avatar";
import HeroName from "./name";

export default function Hero({ locale = "pt-BR", content }) {
  const value = { ...defaults[locale], ...content };
  const ui = (text) => formatMessage(locale, text);
  const name = `${value.introName} ${value.introSurname}`.trim();
  return (
    <Section
      id="inicio"
      className="portfolio-hero"
      aria-labelledby="intro-title"
      bubbles={false}
    >
      <canvas className="hero-room" inert />
      <Container className="hero-content">
        <div className="hero-stage">
          <HeroAvatar
            locale={locale}
            name={name}
            portraitUrl={
              value.heroPortraitId
                ? `${value.mediaBase || "/api/media"}/${value.heroPortraitId}`
                : undefined
            }
            portraitAlt={value.heroPortraitAlt}
          />
        </div>
        <HeroName name={name} />
        <div className="hero-details">
          <p className="hero-role">{value.heroTitle}</p>
          <RichText value={value.introDescription} className="hero-summary" />
        </div>
        <div className="hero-actions">
          <Button asChild className="hero-project-link">
            <a href="#projetos">
              {ui("Conheça meus projetos")}
              <ArrowDown aria-hidden="true" />
            </a>
          </Button>
          <Button asChild variant="outline" className="hero-resume-link">
            <a href={resumeUrl(locale, value)} download>
              <Download aria-hidden="true" />
              {ui("Currículo em PDF")}
            </a>
          </Button>
        </div>
      </Container>
    </Section>
  );
}
