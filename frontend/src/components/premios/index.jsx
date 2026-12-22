"use client";

import { ArrowUpRight, Award } from "lucide-react";
import {
  Container,
  Section,
  SectionHeading,
} from "@/components/portfolio/section";
import {
  SectionRevealIntro,
  useSectionReveal,
} from "@/components/portfolio/section-reveal";
import RichText from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { t } from "@/i18n/messages";
import { useI18n } from "@/i18n/provider";
import ParticleTrophy from "./particle-trophy";

const credentialClass =
  "h-auto min-h-11 max-w-full gap-2 rounded-full border-primary/40 bg-transparent px-4 py-2 text-primary hover:border-primary hover:bg-primary/10 hover:text-primary dark:border-primary/40 dark:bg-transparent dark:hover:bg-primary/10";

function awardLogo(item) {
  if (item.imagemUrl) return item.imagemUrl;
  const institution = `${item.instituicao || ""} ${item.titulo}`;
  if (/letrus/i.test(institution)) return "/awards/logo-letrus.svg";
  if (/olitef|educação financeira|financial education/i.test(institution))
    return "/awards/logo-olitef.png";
  if (
    ["03", "06"].includes(item.id) ||
    /sesi|leitor destaque|destaque em redação|outstanding reader|outstanding writing/i.test(
      institution,
    )
  )
    return "/awards/logo-sesi.svg";
  return null;
}

export default function Premios({ premiosData = [], locale = "pt-BR" }) {
  const { ui } = useI18n();
  const m = t(locale);
  const title = ui("Reconhecimentos");
  const intro = ui(
    "A forma como investigo, escrevo e desenvolvo projetos começou a tomar forma na escola. Os reconhecimentos que recebi nesse período fazem parte dessa trajetória.",
  );
  const sectionRef = useSectionReveal(premiosData, title, intro);

  if (!premiosData.length) return null;
  return (
    <Section
      ref={sectionRef}
      id="premios"
      className="py-12 md:py-20"
      aria-labelledby="awards-title"
      bubbles={false}
    >
      <Container>
        <div className="awards-header mb-5 grid items-center gap-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-6">
          <SectionHeading
            id="awards-title"
            title={title}
            description={<SectionRevealIntro text={intro} />}
            animated
            className="section-reveal-heading mb-0 lg:translate-y-1"
          />
          <ParticleTrophy locale={locale} />
        </div>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {premiosData.map((item) => {
            const logo = awardLogo(item);
            return (
              <li key={item.id} className="section-reveal-card min-w-0">
                <Card className="h-full gap-5 rounded-md border border-border bg-card p-5 text-foreground ring-0 transition-colors focus-within:border-primary/60 hover:border-primary/60 has-data-[slot=card-footer]:pb-5 motion-reduce:transition-none">
                  <CardHeader className="flex items-start justify-between gap-4 p-0">
                    <div className="flex h-14 w-28 min-w-0 items-center">
                      {logo ? (
                        // biome-ignore lint/performance/noImgElement: private draft images need the session request.
                        <img
                          src={logo}
                          alt={
                            logo === "/awards/logo-sesi.svg"
                              ? "SESI"
                              : item.instituicao || item.titulo
                          }
                          width={112}
                          height={56}
                          loading="lazy"
                          className="size-full rounded-sm bg-[#fcfaf6] object-contain p-2"
                        />
                      ) : (
                        <Award
                          className="size-8 text-primary"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    {item.ano && (
                      <time
                        dateTime={String(item.ano)}
                        className="pt-1 text-xs tracking-wider text-primary tabular-nums"
                      >
                        {item.ano}
                      </time>
                    )}
                  </CardHeader>
                  <CardContent className="p-0">
                    <h3 className="font-serif text-2xl leading-tight tracking-tight text-pretty">
                      {item.titulo}
                    </h3>
                    <RichText
                      value={item.descricao}
                      className="mt-3 text-sm leading-relaxed text-muted-foreground"
                    />
                  </CardContent>
                  <CardFooter className="mt-auto rounded-none border-0 bg-transparent p-0">
                    {item.credencialUrl ? (
                      <Button
                        asChild
                        variant="outline"
                        className={credentialClass}
                      >
                        <a
                          href={item.credencialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={ui(
                            "Ver credencial: {0}{1} (abre em nova aba)",
                            {
                              0: item.titulo,
                              1: item.ano ? ` ${item.ano}` : "",
                            },
                          )}
                        >
                          {m.credential}
                          <ArrowUpRight aria-hidden="true" />
                        </a>
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        className={credentialClass}
                        disabled
                        title={ui("Credencial ainda não disponível")}
                      >
                        {m.credential}
                        <ArrowUpRight aria-hidden="true" />
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              </li>
            );
          })}
        </ul>
      </Container>
    </Section>
  );
}
