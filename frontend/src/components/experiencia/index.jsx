"use client";

import { ArrowUpRight, CalendarDays } from "lucide-react";
import { useId, useState } from "react";
import RoomBackground from "@/components/portfolio/room-background";
import { Container, Section } from "@/components/portfolio/section";
import { TypewritingLetters } from "@/components/portfolio/typewritten-text";
import RichText from "@/components/rich-text";
import { Button } from "@/components/ui/button";
import defaults from "@/i18n/default-site.json";
import { useI18n } from "@/i18n/provider";
import { hasSecondaryExperienceImage } from "@/lib/experience-media";
import { cn } from "@/lib/utils";
import ExperienceGallery from "./gallery";
import ExperienceIntro from "./intro";
import ExperienceTimeline from "./timeline";

const copyClass =
  "text-justify text-sm leading-[1.85] text-muted-foreground [&_li+li]:mt-3 [&_strong]:font-semibold [&_strong]:text-highlight";

function renderLetters(letters, start) {
  return <TypewritingLetters letters={letters} start={start} />;
}

function textLength(node) {
  if (typeof node === "string") return Array.from(node).length;
  return node?.text
    ? textLength(node.text)
    : (node?.content?.reduce((sum, child) => sum + textLength(child), 0) ?? 0);
}

function Instagram({ size = 17, ...props }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      {...props}
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function paragraphs(description) {
  if (description?.type !== "doc") return [description, null];
  const [first, ...rest] = description.content || [];
  return [
    first && { type: "doc", content: [first] },
    rest.length ? { type: "doc", content: rest } : null,
  ];
}

function participationPeriod(item, ui) {
  const format = (value) =>
    value === "present"
      ? ui("Presente")
      : `${value.slice(5)}/${value.slice(0, 4)}`;
  return item.inicio
    ? [format(item.inicio), item.fim && format(item.fim)]
        .filter(Boolean)
        .join(" — ")
    : item.periodo;
}

function isPublishedLink(value, instagram) {
  if (!/^https?:\/\//i.test(value || "")) return false;
  try {
    const { hostname, pathname } = new URL(value);
    if (/(?:^|\.)example\.(?:com|net|org)$/i.test(hostname)) return false;
    if (!instagram) return true;
    return /(?:^|\.)instagram\.com$/i.test(hostname) && pathname !== "/";
  } catch {
    return false;
  }
}

export default function Experiencias({
  experiencias = [],
  highlights = false,
  showBackground = true,
  intro,
  mediaBase,
  previewIntro = false,
  showIntro = true,
  startIndex = 0,
}) {
  const { locale, ui } = useI18n();
  const instance = useId();
  const [introComplete, setIntroComplete] = useState(false);
  const introText = intro ?? defaults[locale].experienceIntro;
  if (!experiencias.length && !previewIntro) return null;
  const anchor = (item) =>
    `experiencia-${item.id === "preview" ? instance : item.id}`;
  const metrics = highlights
    ? [
        ["exp-04", "3", ui("Colaboradores supervisionados no VAF")],
        ["exp-04", "12", ui("Textos publicados no VAF")],
        ["exp-05", "4", ui("Integrantes do Jornal Sesi 222")],
        ["exp-03", "16–25", ui("Alunos por turma no MatMov")],
      ].filter(([id]) => experiencias.some((item) => item.id === id))
    : [];

  return (
    <Section
      id="experiencias"
      className="experience-journal pt-7 pb-10 md:pt-18 md:pb-12"
      aria-labelledby={showIntro ? `experience-title-${instance}` : undefined}
      aria-label={showIntro ? undefined : ui("Experiência")}
      bubbles={false}
    >
      {showBackground && <RoomBackground />}
      <Container>
        {showIntro && (
          <ExperienceIntro
            id={`experience-title-${instance}`}
            locale={locale}
            text={introText}
            onCompletionChange={setIntroComplete}
            emphasis={
              locale === "en-US"
                ? /(volunteer work|why|lives easier|fit together)/i
                : /(voluntariado|por que|facilitar a vida|se encaixam)/i
            }
          />
        )}
        {metrics.length > 0 && (
          <ul className="my-8 grid grid-cols-2 gap-4 sm:grid-cols-4 md:mb-12">
            {metrics.map(([id, value, label]) => (
              <li key={label} className="border-t border-timeline pt-4">
                <a
                  href={`#experiencia-${id}`}
                  className="block min-h-11 wrap-anywhere rounded-sm focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <span className="block font-serif text-4xl leading-none text-primary md:text-5xl">
                    {value}
                  </span>
                  <span className="mt-2 block text-sm leading-snug text-muted-foreground">
                    {label}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
        <div
          className="experience-stories relative mt-8 md:mt-12"
          data-experience-intro-pending={
            showIntro && introText.trim() && !introComplete ? "" : undefined
          }
        >
          {experiencias.length > 0 && (
            <ExperienceTimeline key={experiencias.map(anchor).join(",")} />
          )}
          {experiencias.map((item, index) => {
            const hasImages =
              item.imagemUrl ||
              hasSecondaryExperienceImage(item) ||
              item.imagensAdicionais?.length;
            const reversed = (startIndex + index) % 2 === 1;
            const [context, contribution] = paragraphs(item.descricao);
            const contextLength = textLength(context);
            const category = Array.from(item.categoria || "");
            const title = Array.from(item.titulo || "");
            const role = Array.from(item.papel || "");
            const links = [
              [item.siteUrl, ui("Site"), null],
              [item.instagramUrl, ui("Instagram"), Instagram],
            ].filter(([url, , icon]) => isPublishedLink(url, Boolean(icon)));
            return (
              <article
                key={item.id}
                id={anchor(item)}
                style={{
                  "--experience-heading-length":
                    category.length + title.length + role.length,
                }}
                className={cn(
                  "experience-story relative grid scroll-mt-28 grid-cols-1 gap-y-4 pt-6 pb-10 pl-6 outline-none last:pb-10 md:last:pb-20 focus-visible:ring-2 focus-visible:ring-primary md:grid-cols-2 md:grid-rows-[auto_auto_auto_1fr] md:gap-x-14 md:pt-8 md:pb-16 md:pl-0 lg:gap-x-22 [&>*]:min-w-0",
                  !hasImages && "experience-story-no-image",
                )}
                tabIndex={-1}
                aria-labelledby={`${anchor(item)}-title`}
              >
                <p
                  className={cn(
                    "experience-date relative z-10 flex min-h-7 justify-self-start items-center gap-2 text-xs md:min-h-10 md:rounded-lg md:border md:border-timeline md:bg-card md:px-3 md:py-2 text-primary tabular-nums md:row-start-1 md:px-3.5 md:text-xs",
                    reversed ? "md:col-start-1" : "md:col-start-2",
                  )}
                >
                  <span className="experience-date-label inline-flex items-center gap-2">
                    <CalendarDays size={15} aria-hidden="true" />
                    <span>{participationPeriod(item, ui)}</span>
                  </span>
                </p>
                <div className="experience-card md:contents">
                  <header
                    data-experience-typewriting
                    className={cn(
                      "experience-story-heading md:row-start-2",
                      reversed ? "md:col-start-1" : "md:col-start-2",
                    )}
                  >
                    <div className="mb-2">
                      {item.categoria && (
                        <p className="text-[10px] leading-relaxed font-medium tracking-[.12em] text-muted-foreground uppercase">
                          {renderLetters(category)}
                        </p>
                      )}
                    </div>
                    <h3
                      id={`${anchor(item)}-title`}
                      className="font-[family-name:var(--font-signature)] text-[clamp(1.875rem,4vw,2.625rem)] leading-[1.2] font-normal text-pretty"
                    >
                      {renderLetters(title, category.length)}
                    </h3>
                    {item.papel && (
                      <p className="mt-2.5 text-xs leading-relaxed font-semibold text-primary">
                        {renderLetters(role, category.length + title.length)}
                      </p>
                    )}
                  </header>
                  <RichText
                    value={context}
                    data-experience-typewriting
                    renderText={renderLetters}
                    className={cn(
                      "experience-context md:row-start-3",
                      copyClass,
                      reversed ? "md:col-start-1" : "md:col-start-2",
                    )}
                  />
                  {Boolean(hasImages) && (
                    <figure
                      className={cn(
                        "experience-figure self-center md:row-span-4 md:row-start-1",
                        reversed ? "md:col-start-2" : "md:col-start-1",
                      )}
                    >
                      <ExperienceGallery item={item} mediaBase={mediaBase} />
                      {item.imagemLegenda && (
                        <figcaption className="sr-only">
                          {item.imagemLegenda}
                        </figcaption>
                      )}
                    </figure>
                  )}
                  <div
                    style={{
                      "--experience-context-length": contextLength,
                    }}
                    className={cn(
                      "experience-body md:row-start-4",
                      reversed ? "md:col-start-1" : "md:col-start-2",
                    )}
                  >
                    <RichText
                      value={contribution}
                      className={copyClass}
                      data-experience-typewriting
                      renderText={renderLetters}
                    />
                    {!!links.length && (
                      <div
                        className="experience-links mt-6 flex flex-wrap gap-2.5"
                        style={{
                          "--experience-description-length":
                            contextLength + textLength(contribution),
                        }}
                      >
                        {links.map(([url, label, Icon], linkIndex) => (
                          <Button
                            asChild
                            key={label}
                            variant={
                              linkIndex === 0 && !Icon ? "default" : "outline"
                            }
                            className={cn(
                              "h-11 gap-2 border-highlight px-4 text-xs font-semibold text-highlight hover:border-highlight hover:bg-highlight hover:text-background",
                              linkIndex === 0 && !Icon
                                ? "bg-highlight text-background dark:bg-highlight dark:text-background dark:hover:bg-highlight/85"
                                : "bg-card",
                            )}
                          >
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={ui("{0} de {1} (abre em nova aba)", {
                                0: label,
                                1: item.titulo,
                              })}
                            >
                              {Icon && <Icon size={17} aria-hidden="true" />}
                              {label}
                              <ArrowUpRight size={16} aria-hidden="true" />
                            </a>
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}
