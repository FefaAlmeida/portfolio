import { Container, Section } from "@/components/portfolio/section";
import { hasText } from "@/components/rich-text";
import defaults from "@/i18n/default-site.json";
import ConnectionStory from "./connection-story";

export function aboutParagraphs(content) {
  return content.aboutParagraphs?.content?.filter(hasText) || [];
}

export default function About({
  locale = "pt-BR",
  content = defaults[locale],
  projectsInvitation,
  publicPanel = false,
}) {
  const paragraphs = aboutParagraphs(content);
  if (publicPanel && !paragraphs.length) return null;
  return (
    <Section
      id="sobre"
      className="z-[1] pt-14 pb-8 md:pt-24 md:pb-16"
      aria-label={content.aboutTitle}
      bubbles={false}
    >
      <Container>
        {paragraphs.length > 0 && (
          <ConnectionStory
            english={locale === "en-US"}
            blocks={paragraphs}
            images={content.aboutImages}
            mediaBase={content.mediaBase}
            publicPanel={publicPanel}
            projectsInvitation={projectsInvitation}
            showProjectsArrow={Boolean(content.projectsIntro)}
          />
        )}
      </Container>
    </Section>
  );
}
