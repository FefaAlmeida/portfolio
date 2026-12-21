import BubbleField from "@/components/bubble-field";
import AnimatedTitleLetters from "@/components/portfolio/animated-title-letters";
import { cn } from "@/lib/utils";

export function Container({ className, ...props }) {
  return (
    <div
      data-slot="portfolio-container"
      className={cn("relative z-10 mx-auto w-full max-w-[1072px]", className)}
      {...props}
    />
  );
}

export function Section({ className, children, bubbles = true, id, ...props }) {
  return (
    <section
      id={id}
      tabIndex={id ? -1 : undefined}
      className={cn(
        "relative isolate scroll-mt-6 bg-background px-[var(--portfolio-gutter)] wrap-anywhere text-foreground",
        className,
      )}
      {...props}
    >
      {bubbles && <BubbleField />}
      {children}
    </section>
  );
}

export function SectionHeading({
  title,
  description,
  className,
  id,
  animated = false,
}) {
  return (
    <header className={cn("portfolio-section-heading mb-9", className)}>
      <h2
        id={id}
        aria-label={animated ? title : undefined}
        className="font-[family-name:var(--font-signature)] text-[clamp(2.25rem,9vw,2.75rem)] md:text-[clamp(2rem,4vw,3.125rem)] leading-[1.2] font-normal tracking-[-.035em]"
      >
        {animated ? <AnimatedTitleLetters text={title} /> : title}
      </h2>
      {description && (
        <p className="mt-4 max-w-[680px] text-sm leading-[1.85] text-muted-foreground">
          {description}
        </p>
      )}
    </header>
  );
}
