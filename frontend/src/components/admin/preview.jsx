"use client";
import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useEffect, useState } from "react";
import ArticlePreviewCard from "@/components/card";
import Experiencias from "@/components/experiencia";
import Hero from "@/components/hero";
import { Contact, Education, Skills } from "@/components/portfolio/career";
import RoomBackground from "@/components/portfolio/room-background";
import Premios from "@/components/premios";
import Projects from "@/components/projects";
import About from "@/components/sobreMim";
import { I18nProvider, useI18n } from "@/i18n/provider";

const previewWidths = {
  inicio: "max-w-7xl",
  sobre: "max-w-7xl",
  projetos: "max-w-[480px]",
  experiencias: "max-w-7xl",
  premios: "max-w-4xl",
  "premios-secao": "max-w-7xl",
};

function WorkPreview({ children }) {
  return (
    <div className="projects-experiences relative isolate bg-background">
      <RoomBackground />
      {children}
    </div>
  );
}

function SectionPreview({ kind, locale, draft }) {
  const { ui } = useI18n();
  const [content, setContent] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/${kind}?locale=${locale}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json();
      })
      .then((result) => {
        if (!controller.signal.aborted) setContent(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [kind, locale]);
  const work =
    kind === "premios" ? (
      <Premios
        locale={locale}
        premiosData={content ?? undefined}
        intro={draft.awardsIntro}
        previewIntro
      />
    ) : (
      <WorkPreview>
        {kind === "projetos" ? (
          <Projects
            locale={locale}
            content={draft}
            projects={content ?? undefined}
          />
        ) : (
          <Experiencias
            experiencias={content ?? undefined}
            intro={draft.experienceIntro}
            showBackground={false}
            previewIntro
          />
        )}
      </WorkPreview>
    );
  return (
    <>
      {work}
      {!content && (
        <output className="relative block px-[var(--portfolio-gutter)] pb-6 text-sm text-muted-foreground">
          {ui(
            failed
              ? "Não foi possível carregar os itens publicados neste idioma."
              : "Carregando itens publicados…",
          )}
        </output>
      )}
    </>
  );
}

export default function DraftPreview({
  open,
  onOpenChange,
  kind,
  id,
  position,
  draft,
  locale = "pt-BR",
  contactDefaults,
}) {
  const { ui } = useI18n();
  const item = {
    ...draft,
    id: id || "preview",
    imagemUrl: draft.imagemId ? `/api/media/${draft.imagemId}` : "",
    credencialUrl: draft.credencialId
      ? `/api/media/${draft.credencialId}`
      : draft.credencialUrl,
  };
  return (
    <I18nProvider locale={locale}>
      <Dialog.Root open={open} onOpenChange={onOpenChange}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
          <Dialog.Content
            aria-describedby={undefined}
            data-portfolio=""
            className={`dark fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-background font-[family-name:var(--font-geist-sans)] text-foreground shadow-xl outline-none ${previewWidths[kind] || "max-w-7xl"}`}
          >
            <div className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-4 py-2">
              <Dialog.Title className="text-sm font-medium">
                {ui("Preview do item")}
              </Dialog.Title>
              <Dialog.Close
                aria-label={ui("Fechar prévia")}
                className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-border transition-colors hover:bg-primary/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:size-9"
              >
                <X aria-hidden="true" className="size-4" />
              </Dialog.Close>
            </div>
            <div
              data-portfolio-preview-scroll=""
              className="project-dialog-scroll min-h-0 overflow-y-auto overscroll-contain"
            >
              {kind === "inicio" && (
                <Hero
                  content={draft}
                  locale={locale}
                  contactDefaults={contactDefaults}
                />
              )}
              {open && kind === "sobre" && (
                <>
                  <About locale={locale} content={draft} />
                  <SectionPreview
                    key={locale}
                    kind="projetos"
                    locale={locale}
                    draft={draft}
                  />
                </>
              )}
              {open &&
                (kind === "projetos-secao" ||
                  kind === "experiencias-secao") && (
                  <SectionPreview
                    key={`${kind}-${locale}`}
                    kind={
                      kind === "projetos-secao" ? "projetos" : "experiencias"
                    }
                    locale={locale}
                    draft={draft}
                  />
                )}
              {kind === "competencias" && (
                <Skills locale={locale} content={draft} />
              )}
              {open && kind === "premios-secao" && (
                <SectionPreview
                  key={locale}
                  kind="premios"
                  locale={locale}
                  draft={draft}
                />
              )}
              {kind === "educacao" && (
                <Education locale={locale} content={draft} />
              )}
              {kind === "contato" && (
                <Contact
                  locale={locale}
                  content={draft}
                  contactDefaults={contactDefaults}
                />
              )}
              {kind === "projetos" && (
                <WorkPreview>
                  <div className="relative px-4 py-5 sm:px-5">
                    <ArticlePreviewCard projeto={item} locale={locale} />
                  </div>
                </WorkPreview>
              )}
              {kind === "experiencias" && (
                <WorkPreview>
                  <Experiencias
                    experiencias={[item]}
                    showBackground={false}
                    showIntro={false}
                    startIndex={position}
                  />
                </WorkPreview>
              )}
              {kind === "premios" && (
                <Premios premiosData={[item]} locale={locale} />
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </I18nProvider>
  );
}
