"use client";

import { ArrowUpRight, Award } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import layout from "@/components/portfolio/particle-intro.module.css";
import RoomBackground from "@/components/portfolio/room-background";
import { Container, Section } from "@/components/portfolio/section";
import { useSectionReveal } from "@/components/portfolio/section-reveal";
import TypewrittenText from "@/components/portfolio/typewritten-text";
import RichText from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import defaults from "@/i18n/default-site.json";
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

export default function Premios({
  premiosData = [],
  locale = "pt-BR",
  intro = defaults[locale].awardsIntro,
  previewIntro = false,
}) {
  const { ui } = useI18n();
  const m = t(locale);
  const title = ui("Reconhecimentos");
  const gridRef = useSectionReveal(premiosData, {
    pendingAttribute: "data-awards-intro-pending",
  });
  const sceneRef = useRef(null);
  const [playing, setPlaying] = useState();
  const [cardsReady, setCardsReady] = useState(false);
  const changeFormation = useCallback((next) => {
    setPlaying(next);
    if (next !== true) setCardsReady(next === undefined);
  }, []);

  if (!premiosData.length && !previewIntro) return null;
  return (
    <Section
      id="premios"
      className="pb-12 outline-none md:pb-20"
      aria-labelledby="awards-title"
      bubbles={false}
    >
      <h2 id="awards-title" className="sr-only">
        {title}
      </h2>
      <div className="awards-intro relative isolate -mx-[var(--portfolio-gutter)] px-[var(--portfolio-gutter)] py-6 md:py-8">
        <RoomBackground />
        <Container className={layout.scene} ref={sceneRef}>
          <TypewrittenText
            as="p"
            className={layout.copy}
            text={intro}
            playing={playing}
            letterInterval={12}
            typingMilestone={{
              remainingCharacters: 30,
              onReach: () => setCardsReady(true),
            }}
            italic={
              locale === "en-US"
                ? /I received the awards[^.!?]*[.!?]?/i
                : /Nessa etapa da minha formação[^.!?]*[.!?]?/i
            }
            emphasis={
              locale === "en-US"
                ? /(at school|into practice|recognitions)/i
                : /(na escola|em prática|reconhecimentos)/i
            }
          />
          <ParticleTrophy
            locale={locale}
            sceneRef={sceneRef}
            onFormationChange={changeFormation}
          />
        </Container>
      </div>
      <Container className="pt-6 md:pt-8">
        <ul
          ref={gridRef}
          className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          data-awards-intro-pending={
            intro.trimEnd() && !cardsReady ? "" : undefined
          }
        >
          {premiosData.map((item) => {
            const logo = awardLogo(item);
            return (
              <li
                key={item.id}
                className="section-reveal-card relative isolate min-w-0"
              >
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
