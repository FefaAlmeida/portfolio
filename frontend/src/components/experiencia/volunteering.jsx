import {
  Container,
  Section,
  SectionHeading,
} from "@/components/portfolio/section";
import RichText from "@/components/rich-text";
import { formatMessage } from "@/i18n/format";

export default function Volunteering({ experiences, locale }) {
  const projects = experiences.filter(({ categoria, papel }) =>
    /volunt[aáe]/i.test(`${categoria} ${papel}`),
  );
  if (!projects.length) return null;

  return (
    <Section
      id="experiencias"
      className="border-t py-10 md:py-14"
      aria-labelledby="volunteering-title"
      bubbles={false}
    >
      <Container>
        <SectionHeading
          id="volunteering-title"
          title={formatMessage(locale, "Voluntariado")}
        />
        <div className="grid gap-4 md:grid-cols-2">
          {projects.map(({ id, titulo, descricao }) => (
            <article
              key={id}
              id={`experiencia-${id}`}
              className="scroll-mt-28 rounded-md border bg-card p-5 md:p-6"
            >
              <h3 className="font-serif text-2xl tracking-tight">{titulo}</h3>
              <RichText
                value={
                  descricao?.type === "doc"
                    ? { ...descricao, content: descricao.content?.slice(0, 1) }
                    : descricao
                }
                className="mt-3 text-sm leading-relaxed text-muted-foreground"
              />
            </article>
          ))}
        </div>
      </Container>
    </Section>
  );
}
