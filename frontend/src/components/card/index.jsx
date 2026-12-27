"use client";

import { ArrowUpRight, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import ProjectMedia from "@/components/project-media";
import RichText, { hasText } from "@/components/rich-text";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { t } from "@/i18n/messages";
import { useI18n } from "@/i18n/provider";
import { projectCover } from "@/lib/project-media";
import { cn } from "@/lib/utils";
import ProjectFeatures from "./project-features";

function Technologies({ items = [], label, compact = false }) {
  return (
    <ul
      className="work-technologies flex min-w-0 flex-wrap gap-1"
      aria-label={label}
    >
      {items.map((tech) => (
        <li key={tech} className="min-w-0 max-w-full">
          <Badge
            className={cn(
              "max-w-full wrap-anywhere whitespace-normal",
              compact && "px-2 py-px text-[9px]",
            )}
          >
            {tech}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

export default function ArticlePreviewCard({ projeto, locale = "pt-BR" }) {
  const { ui } = useI18n();
  const dialogRef = useRef(null);
  const [canOpen, setCanOpen] = useState(false);
  useEffect(() => setCanOpen(true), []);
  if (!projeto) return null;
  const m = t(locale);
  const cover = projectCover(projeto);
  const luminarLogo =
    projeto.id === "luminar" &&
    cover.url &&
    (!cover.name || cover.name === "luminar_logo.jpeg") &&
    cover.color.toLowerCase() === "#fefefe";
  const development = projeto.tagDireita === "EM DESENVOLVIMENTO";
  const details = projeto.detalhes;
  const additional = [
    hasText(projeto.solucao) ? projeto.solucao : details?.modeloNegocio,
    details?.diferencial,
  ].filter(hasText);
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          disabled={!canOpen}
          className="section-reveal-card work-card group relative isolate flex w-full min-w-0 cursor-pointer rounded-sm md:rounded-2xl text-left outline-none transition-transform duration-500 enabled:hover:-translate-y-1 focus-visible:-translate-y-1 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset disabled:cursor-wait motion-reduce:transform-none motion-reduce:transition-none"
          aria-label={ui("Ver detalhes de {0}", { 0: projeto.titulo })}
        >
          <Card className="work-card-content w-full flex-1 gap-0 rounded-sm md:rounded-2xl border p-0 ring-0 transition-colors duration-300 motion-reduce:transition-none">
            <Badge
              variant={development ? "development" : "completed"}
              className="absolute top-4 left-4 z-10 max-w-[calc(100%-2rem)] text-[9px]"
            >
              {ui(development ? "Em desenvolvimento" : "Concluído")}
            </Badge>
            <div
              className="work-cover relative flex aspect-video w-full items-center justify-center overflow-hidden"
              style={{ backgroundColor: luminarLogo ? "#f4eee1" : cover.color }}
            >
              {/* biome-ignore lint/performance/noImgElement: authenticated draft media uses the original session. */}
              <img
                src={cover.url || "/file.svg"}
                alt={cover.alt || ""}
                loading="lazy"
                className={
                  luminarLogo
                    ? "max-h-[82%] max-w-[82%] object-contain mix-blend-multiply"
                    : cover.fillsFrame
                      ? "absolute inset-0 size-full object-cover"
                      : "max-h-full max-w-full object-contain"
                }
              />
            </div>
            <CardContent className="space-y-2 p-4 md:space-y-3 md:p-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="min-w-0 font-serif text-[26px] md:text-[30px] leading-tight font-normal [overflow-wrap:anywhere]">
                  {projeto.titulo}
                </h3>
                <span
                  className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-primary"
                  aria-hidden="true"
                >
                  <span className="work-card-action hidden whitespace-nowrap opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 md:inline [@media(hover:none)]:opacity-100 motion-reduce:transition-none">
                    {m.viewProject}
                  </span>
                  <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-focus-visible:translate-x-0.5 group-focus-visible:-translate-y-0.5 motion-reduce:transform-none motion-reduce:transition-none" />
                </span>
              </div>
              <RichText
                value={
                  hasText(projeto.pitch)
                    ? projeto.pitch
                    : projeto.subtitulo || projeto.descricao
                }
                links={false}
                className="line-clamp-2 min-h-[3.2em] text-[13px] leading-[1.6] text-muted-foreground [overflow-wrap:anywhere]"
              />
              <div className="hidden md:block">
                <Technologies
                  items={projeto.tecnologias}
                  label={ui("Tecnologias")}
                  compact
                />
              </div>
            </CardContent>
          </Card>
        </button>
      </DialogTrigger>
      <DialogContent
        data-portfolio=""
        ref={dialogRef}
        onEscapeKeyDown={(event) => {
          const dialog = dialogRef.current;
          if (
            dialog?.dataset.videoExpanded === "true" ||
            (document.fullscreenElement &&
              dialog?.contains(document.fullscreenElement))
          ) {
            // Let the video leave fullscreen without also dismissing its dialog.
            event.preventDefault();
          }
        }}
        className="dark portfolio-project-modal flex h-dvh max-h-dvh w-full max-w-none flex-col gap-0 overflow-hidden rounded-none border-0 bg-card p-0 max-sm:inset-0 max-sm:translate-none sm:h-auto sm:max-h-[calc(100dvh-4rem)] sm:w-[calc(100%-4rem)] sm:max-w-[880px] sm:rounded-[22px] sm:border data-[video-expanded=true]:inset-0 data-[video-expanded=true]:h-dvh data-[video-expanded=true]:max-h-none data-[video-expanded=true]:w-screen data-[video-expanded=true]:max-w-none data-[video-expanded=true]:translate-none data-[video-expanded=true]:rounded-none"
        overlayClassName="bg-black/70 backdrop-blur-sm dark:bg-black/70"
        showCloseButton={false}
        aria-describedby={undefined}
      >
        <header className="grid shrink-0 grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2 px-3 pt-3 pb-3 sm:gap-3 sm:px-8 sm:pt-6 sm:pb-4">
          <DialogTitle className="col-start-2 text-center font-serif text-[clamp(1.5rem,7vw,2rem)] leading-[1.15] font-normal tracking-tight [overflow-wrap:anywhere] sm:text-[38px]">
            {projeto.titulo}
          </DialogTitle>
          <DialogClose asChild>
            <Button
              variant="outline"
              size="icon"
              className="size-11 rounded-full bg-card"
              aria-label={ui("Fechar")}
            >
              <X aria-hidden="true" />
            </Button>
          </DialogClose>
        </header>
        <div className="project-dialog-scroll work-modal-scroll min-h-0 flex-1 overflow-auto overscroll-contain px-4 pb-[max(28px,env(safe-area-inset-bottom))] [overflow-wrap:anywhere] sm:px-8 sm:pb-8">
          <ProjectMedia project={projeto} />
          <div className="mt-6 space-y-3 text-sm leading-[1.85] text-muted-foreground">
            {projeto.descricao != null ? (
              <RichText value={projeto.descricao} />
            ) : (
              <>
                <RichText
                  value={
                    hasText(projeto.pitch) ? projeto.pitch : projeto.problema
                  }
                />
                {additional.map((text) => (
                  <RichText key={JSON.stringify(text)} value={text} />
                ))}
              </>
            )}
          </div>
          <ProjectFeatures profiles={details?.perfis} />
          <footer className="mt-7 flex flex-wrap items-center justify-between gap-4">
            <Technologies
              items={projeto.tecnologias}
              label={ui("Tecnologias")}
            />
            <div className="flex flex-wrap gap-3">
              {projeto.linkDeploy && (
                <Button asChild variant="outline" className="h-11">
                  <a
                    href={projeto.linkDeploy}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {m.visitPlatform}
                  </a>
                </Button>
              )}
              {projeto.linkGithub && (
                <Button
                  asChild
                  className="work-code-link h-11 bg-[#111] text-white hover:bg-primary dark:bg-white dark:text-[#111] dark:hover:bg-primary"
                >
                  <a
                    href={projeto.linkGithub}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <svg
                      className="size-5"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M12 .75a11.25 11.25 0 0 0-3.56 21.92c.56.1.77-.24.77-.54v-2.1c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1 .1.97 2.24 3.29 1.27.1-.73.4-1.23.72-1.51-2.5-.29-5.13-1.25-5.13-5.56 0-1.23.44-2.23 1.16-3.02-.12-.29-.5-1.43.11-2.98 0 0 .95-.3 3.1 1.15a10.75 10.75 0 0 1 5.64 0c2.15-1.45 3.1-1.15 3.1-1.15.61 1.55.23 2.69.11 2.98.72.79 1.16 1.79 1.16 3.02 0 4.32-2.63 5.27-5.14 5.55.4.35.76 1.03.76 2.08v2.78c0 .3.2.65.78.54A11.25 11.25 0 0 0 12 .75Z" />
                    </svg>
                    {ui("Ver código")}
                    <ArrowUpRight aria-hidden="true" />
                  </a>
                </Button>
              )}
            </div>
          </footer>
        </div>
      </DialogContent>
    </Dialog>
  );
}
