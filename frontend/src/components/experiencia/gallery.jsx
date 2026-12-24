"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { useI18n } from "@/i18n/provider";
import {
  experienceImageSettings,
  hasDefaultExperienceLogo,
  hasSecondaryExperienceImage,
} from "@/lib/experience-media";
import { cn } from "@/lib/utils";

export default function ExperienceGallery({ item }) {
  const { ui } = useI18n();
  const isMatmov =
    hasDefaultExperienceLogo(item) && item.imagemLogoPadrao !== false;
  const slides = [
    ...(isMatmov
      ? [
          {
            key: "logo",
            url: "/matmov.png",
            alt: ui("Logo do MatMov"),
            logo: true,
          },
        ]
      : []),
    ...(item.imagemUrl
      ? [
          {
            key: "primary",
            url: item.imagemUrl,
            alt:
              item.imagemAlt || ui("Imagem do projeto {0}", { 0: item.titulo }),
            primary: true,
          },
        ]
      : []),
    ...(hasSecondaryExperienceImage(item)
      ? [
          {
            key: "secondary",
            url:
              item.imagemSecundariaUrl ||
              `/api/media/${item.imagemSecundariaId}`,
            alt:
              item.imagemSecundariaAlt ||
              ui("Outra imagem de {0}", { 0: item.titulo }),
          },
        ]
      : []),
    ...(item.imagensAdicionais || []).map(({ assetId, alt }) => ({
      key: assetId,
      url: `/api/media/${assetId}`,
      alt: alt || ui("Outra imagem de {0}", { 0: item.titulo }),
    })),
  ];
  const uniform = item.imagensUniformes === true;
  const [api, setApi] = useState(null);
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(true);
  const container = useRef(null);
  const progress = useRef(null);
  const elapsed = useRef(0);

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPaused(motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!api) return;
    function update() {
      setSelected(api.selectedScrollSnap());
      elapsed.current = 0;
      if (progress.current) progress.current.style.transform = "scaleX(0)";
    }
    update();
    api.on("select", update);
    api.on("reInit", update);
    return () => {
      api.off("select", update);
      api.off("reInit", update);
    };
  }, [api]);

  useEffect(() => {
    if (!api || paused || slides.length < 2) return;
    let frame = 0;
    let visible = false;
    let started = null;
    function tick(now) {
      if (started !== null) elapsed.current += now - started;
      started = now;
      if (elapsed.current >= 3000) api.scrollNext();
      if (progress.current)
        progress.current.style.transform = `scaleX(${Math.min(elapsed.current / 3000, 1)})`;
      frame = requestAnimationFrame(tick);
    }
    function schedule() {
      cancelAnimationFrame(frame);
      started = null;
      if (visible && !document.hidden) frame = requestAnimationFrame(tick);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    observer.observe(container.current);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [api, paused, slides.length]);

  function frame(slide) {
    const { adjustment, focus } = slide.primary
      ? experienceImageSettings(item)
      : { adjustment: item.imagemAjuste || "natural", focus: 50 };
    const natural =
      slides.length > 1 && !uniform && !slide.logo && adjustment === "natural";
    const withMargin = !uniform && (slide.logo || adjustment === "contain");
    const cover = uniform || (!withMargin && adjustment === "cover");
    return (
      <div
        className={cn(
          "experience-image-frame relative grid w-full place-items-center overflow-hidden rounded-sm",
          !natural && "aspect-[4/3]",
          slide.logo && "border border-timeline bg-[#f8f8f6]",
          !isMatmov && withMargin && "border border-timeline",
        )}
        style={{
          backgroundColor:
            !slide.logo && withMargin ? item.imagemBg : undefined,
        }}
      >
        {/* biome-ignore lint/performance/noImgElement: authenticated previews need the media session. */}
        <img
          src={slide.url}
          alt={slide.alt}
          loading="lazy"
          decoding="async"
          className={cn(
            "block w-full",
            natural ? "aspect-[auto_4/3] h-auto" : "absolute inset-0 h-full",
            withMargin && "p-[15%]",
            cover ? "object-cover" : "object-contain",
          )}
          style={cover ? { objectPosition: `center ${focus}%` } : undefined}
        />
      </div>
    );
  }

  return (
    <div ref={container} className="experience-gallery">
      {slides.length === 1 ? (
        frame(slides[0])
      ) : (
        <Carousel
          setApi={setApi}
          opts={{
            loop: true,
            breakpoints: {
              "(prefers-reduced-motion: reduce)": { duration: 0 },
            },
          }}
          tabIndex={0}
          aria-label={ui("Imagens de {0}", { 0: item.titulo })}
        >
          <div className="relative">
            {/* Let the selected slide set the viewport height in the natural layout. */}
            <CarouselContent>
              {slides.map((slide, index) => (
                <CarouselItem
                  key={slide.key}
                  className={cn(!uniform && index !== selected && "h-0")}
                >
                  {frame(slide)}
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious
              variant="default"
              className="left-2 size-11"
              aria-label={ui("Imagem anterior")}
            />
            <CarouselNext
              variant="default"
              className="right-2 size-11"
              aria-label={ui("Próxima imagem")}
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[5px] bg-highlight/15"
            >
              <span
                ref={progress}
                className="block size-full origin-left scale-x-0 bg-highlight"
              />
            </div>
            <Button
              size="icon"
              className="absolute right-3 bottom-[17px] size-11 rounded-md"
              onClick={() => setPaused((value) => !value)}
              aria-label={ui(
                paused ? "Iniciar troca automática" : "Pausar troca automática",
              )}
            >
              {paused ? (
                <Play aria-hidden="true" className="size-4 fill-current" />
              ) : (
                <Pause aria-hidden="true" className="size-4 fill-current" />
              )}
            </Button>
          </div>
        </Carousel>
      )}
    </div>
  );
}
