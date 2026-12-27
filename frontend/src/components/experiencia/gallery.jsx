"use client";

import { useCallback, useEffect, useState } from "react";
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

const arrowClass =
  "size-11 cursor-pointer rounded-full text-white hover:bg-transparent hover:text-white dark:hover:bg-transparent focus-visible:ring-white/80 before:absolute before:inset-1.5 before:rounded-full before:border before:border-white/20 before:bg-black/55 hover:before:bg-black/75 focus-visible:before:bg-black/75 [&>svg]:relative [&>svg]:size-4 [&>svg]:stroke-[1.5]";

export default function ExperienceGallery({ item, mediaBase = "/api/media" }) {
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
              `${mediaBase}/${item.imagemSecundariaId}`,
            alt:
              item.imagemSecundariaAlt ||
              ui("Outra imagem de {0}", { 0: item.titulo }),
          },
        ]
      : []),
    ...(item.imagensAdicionais || []).map(({ assetId, alt }) => ({
      key: assetId,
      url: `${mediaBase}/${assetId}`,
      alt: alt || ui("Outra imagem de {0}", { 0: item.titulo }),
    })),
  ];
  const uniform = item.imagensUniformes === true;
  const [api, setApi] = useState(null);
  const [selected, setSelected] = useState(0);
  const [referenceImage, setReferenceImage] = useState(null);
  const referenceUrl = uniform ? slides[0]?.url : undefined;
  const referenceRatio =
    referenceImage?.url === referenceUrl
      ? referenceImage?.aspectRatio
      : undefined;
  const measureReference = useCallback(
    (image) => {
      if (!image?.naturalWidth || !image.naturalHeight) return;
      const aspectRatio = `${image.naturalWidth} / ${image.naturalHeight}`;
      setReferenceImage((previous) =>
        previous?.url === referenceUrl && previous?.aspectRatio === aspectRatio
          ? previous
          : { url: referenceUrl, aspectRatio },
      );
    },
    [referenceUrl],
  );

  useEffect(() => {
    if (!api) return;
    function update() {
      setSelected(api.selectedScrollSnap());
    }
    update();
    api.on("select", update);
    api.on("reInit", update);
    return () => {
      api.off("select", update);
      api.off("reInit", update);
    };
  }, [api]);

  function frame(slide) {
    const isReference = uniform && slide === slides[0];
    const { adjustment, focus } = slide.primary
      ? experienceImageSettings(item)
      : { adjustment: item.imagemAjuste || "natural", focus: 50 };
    const natural =
      slides.length > 1 && !uniform && !slide.logo && adjustment === "natural";
    const withMargin = !uniform && (slide.logo || adjustment === "contain");
    const cover = uniform
      ? !isReference
      : !withMargin && adjustment === "cover";
    return (
      <div
        className={cn(
          "experience-image-frame relative grid w-full place-items-center overflow-hidden rounded-sm",
          !natural && "aspect-[4/3]",
          slide.logo && "border border-timeline bg-[#f8f8f6]",
          !isMatmov && withMargin && "border border-timeline",
        )}
        style={{
          aspectRatio: referenceRatio,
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
          ref={isReference ? measureReference : undefined}
          onLoad={
            isReference
              ? (event) => measureReference(event.currentTarget)
              : undefined
          }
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
    <div className="experience-gallery">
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
            variant="ghost"
            className={cn(arrowClass, "left-1")}
            aria-label={ui("Imagem anterior")}
          />
          <CarouselNext
            variant="ghost"
            className={cn(arrowClass, "right-1")}
            aria-label={ui("Próxima imagem")}
          />
        </Carousel>
      )}
    </div>
  );
}
