import { ArrowDown } from "lucide-react";
import PortfolioLink, {
  ResumeLink,
} from "@/components/portfolio/portfolio-link";
import { Container, Section } from "@/components/portfolio/section";
import RichText from "@/components/rich-text";
import defaults from "@/i18n/default-site.json";
import { formatMessage } from "@/i18n/format";
import { contactChannels } from "@/lib/contact";
import HeroAvatar from "./avatar";
import HeroName from "./name";

export default function Hero({
  locale = "pt-BR",
  content,
  contactDefaults = {},
}) {
  const value = { ...defaults[locale], ...content };
  const { emailUrl, whatsappUrl } = contactChannels(value, contactDefaults);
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
          <PortfolioLink
            href="#projetos"
            label={formatMessage(locale, "Conheça meus projetos")}
            endIcon={ArrowDown}
            primary
            className="font-bold"
          />
          <ResumeLink
            locale={locale}
            content={value}
            primary={!emailUrl && !whatsappUrl}
          />
        </div>
      </Container>
    </Section>
  );
}
