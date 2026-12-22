import { Container, Section } from "@/components/portfolio/section";
import { hasText } from "@/components/rich-text";
import defaults from "@/i18n/default-site.json";
import ConnectionStory from "./connection-story";

export default function About({
  locale = "pt-BR",
  content = defaults[locale],
}) {
  const paragraphs = content.aboutParagraphs.content?.filter(hasText) || [];
  return (
    <Section
      id="sobre"
      className="py-14 md:py-24"
      aria-label={content.aboutTitle}
      bubbles={false}
    >
      <Container>
        {paragraphs.length > 0 && (
          <ConnectionStory
            english={locale === "en-US"}
            blocks={paragraphs}
            images={content.aboutImages}
          />
        )}
      </Container>
    </Section>
  );
}
