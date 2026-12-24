"use client";
import { Maximize, Minimize } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  useCarousel,
} from "@/components/ui/carousel";
import { useI18n } from "@/i18n/provider";
import { projectCover } from "@/lib/project-media";
import { cn } from "@/lib/utils";

function MediaNavigation({ count, selected }) {
  const { ui } = useI18n();
  return (
    <div className="mt-2 flex items-center justify-center gap-3">
      <CarouselPrevious
        className="static m-0 size-11"
        aria-label={ui("Mídia anterior")}
      />
      <output
        className="work-media-count min-w-12 text-center text-sm text-muted-foreground tabular-nums"
        aria-live="polite"
        aria-label={ui("{0} de {1}", { 0: selected + 1, 1: count })}
      >
        {selected + 1}/{count}
      </output>
      <CarouselNext
        className="static m-0 size-11"
        aria-label={ui("Próxima mídia")}
      />
    </div>
  );
}

function ProjectVideo({ media, title }) {
  const { ui } = useI18n();
  const container = useRef(null);
  const video = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const element = video.current;
    let disposed = false;
    const play = () => {
      if (disposed || !element.paused) return;
      element.muted = true;
      element.play().catch(() => {});
    };
    play();
    document.addEventListener("pointerup", play);
    document.addEventListener("keydown", play);
    return () => {
      disposed = true;
      element.pause();
      document.removeEventListener("pointerup", play);
      document.removeEventListener("keydown", play);
    };
  }, []);
  useEffect(() => {
    const change = () =>
      setFullscreen(document.fullscreenElement === container.current);
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);
  useEffect(() => {
    const dialog = container.current.closest('[data-slot="dialog-content"]');
    if (expanded) dialog?.setAttribute("data-video-expanded", "true");
    function exitOnEscape(event) {
      if (
        event.key !== "Escape" ||
        (!expanded && document.fullscreenElement !== container.current)
      )
        return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      setExpanded(false);
    }
    document.addEventListener("keydown", exitOnEscape, true);
    return () => {
      dialog?.removeAttribute("data-video-expanded");
      document.removeEventListener("keydown", exitOnEscape, true);
    };
  }, [expanded]);
  async function toggleFullscreen() {
    if (expanded) {
      setExpanded(false);
      return;
    }
    if (document.fullscreenElement === container.current) {
      await document.exitFullscreen().catch(() => {});
      return;
    }
    try {
      if (!container.current.requestFullscreen)
        throw new Error("Fullscreen unavailable");
      await container.current.requestFullscreen();
    } catch {
      setExpanded(true);
    }
  }
  return (
    <div
      ref={container}
      className={cn(
        "project-video relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-xl bg-black text-white [&:fullscreen]:m-0 [&:fullscreen]:h-dvh [&:fullscreen]:w-screen [&:fullscreen]:rounded-none",
        expanded &&
          "project-video-expanded fixed inset-0 z-40 m-0 h-full rounded-none",
      )}
    >
      <video
        className="pointer-events-none size-full object-contain"
        ref={video}
        src={media.url}
        poster={media.previewUrl}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        disablePictureInPicture
        disableRemotePlayback
        aria-label={media.alt || ui("Demonstração de {0}", { 0: title })}
        onError={() => setFailed(true)}
      />
      {failed && (
        <output className="project-video-error absolute top-4 rounded-lg bg-black/75 px-4 py-2.5 text-sm text-white">
          {ui("Não foi possível reproduzir este vídeo.")}
        </output>
      )}
      {media.legenda && (
        <p className="absolute top-2 left-2 max-w-[calc(100%-1rem)] rounded bg-black/70 p-2 text-sm">
          {media.legenda}
        </p>
      )}
      <Button
        type="button"
        variant="outline"
        className="project-fullscreen-button absolute right-3 bottom-3 size-11 border-white/30 bg-black/60 p-0 text-white hover:bg-black/80 hover:text-white dark:bg-black/60"
        onClick={toggleFullscreen}
        aria-label={
          expanded || fullscreen ? ui("Sair da tela cheia") : ui("Tela cheia")
        }
      >
        {expanded || fullscreen ? (
          <Minimize size={20} aria-hidden="true" />
        ) : (
          <Maximize size={20} aria-hidden="true" />
        )}
      </Button>
    </div>
  );
}

function MediaSlides({ media, project, cover }) {
  const { api } = useCarousel();
  const [selected, setSelected] = useState(0);
  const { ui } = useI18n();

  useEffect(() => {
    if (!api) return;
    const update = () => setSelected(api.selectedScrollSnap());
    update();
    api.on("select", update);
    api.on("reInit", update);
    return () => {
      api.off("select", update);
      api.off("reInit", update);
    };
  }, [api]);

  return (
    <>
      <CarouselContent className="touch-pan-y">
        {media.map((item, index) => (
          <CarouselItem key={item.assetId} inert={index !== selected}>
            {item.tipo === "video" && index === selected ? (
              <ProjectVideo media={item} title={project.titulo} />
            ) : (
              <div
                className="work-media-frame flex aspect-video w-full items-center justify-center overflow-hidden rounded-[14px]"
                style={{
                  backgroundColor:
                    item.corFundo || item.corAutomatica || "#f4eee1",
                }}
              >
                {/* biome-ignore lint/performance/noImgElement: authenticated previews share the same component. */}
                <img
                  src={item.tipo === "video" ? item.previewUrl : item.url}
                  alt={
                    item.alt ||
                    (item.assetId === project.capaId
                      ? ui("Capa de {0}", { 0: project.titulo })
                      : ui("{0} — tela {1}", {
                          0: project.titulo,
                          1: index + 1,
                        }))
                  }
                  className={cn(
                    "h-full w-full",
                    cover.fillsFrame && item.assetId === project.capaId
                      ? "object-cover"
                      : "object-contain",
                  )}
                />
              </div>
            )}
            {item.tipo !== "video" && item.legenda && (
              <p className="mt-2 text-center text-sm">{item.legenda}</p>
            )}
          </CarouselItem>
        ))}
      </CarouselContent>
      {media.length > 1 && (
        <MediaNavigation count={media.length} selected={selected} />
      )}
    </>
  );
}

export default function ProjectMedia({ project }) {
  const { ui } = useI18n();
  const cover = projectCover(project);
  const media = project.midias?.length
    ? project.midias
    : cover.url
      ? [
          {
            assetId: project.capaId || "cover",
            url: cover.url,
            alt: cover.alt || ui("Capa de {0}", { 0: project.titulo }),
            corFundo: cover.color,
          },
        ]
      : [];
  if (media.length === 1 && media[0].tipo === "video")
    return (
      <ProjectVideo
        key={media[0].assetId}
        media={media[0]}
        title={project.titulo}
      />
    );
  if (!media.length) return null;
  return (
    <Carousel
      opts={{
        loop: false,
        breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } },
      }}
      className="work-media"
      tabIndex={media.length > 1 ? 0 : undefined}
      aria-label={ui("Mídias de {0}", { 0: project.titulo })}
    >
      <MediaSlides media={media} project={project} cover={cover} />
    </Carousel>
  );
}
