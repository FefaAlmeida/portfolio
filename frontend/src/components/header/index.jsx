"use client";

import { Menu, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Container } from "@/components/portfolio/section";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/provider";
import { rememberVisitorLocale } from "@/i18n/visitor-locale";
import {
  portfolioNavigation as links,
  portfolioSections,
} from "@/lib/sections";
import { cn } from "@/lib/utils";

const iconClass =
  "site-icon-button size-11 min-[1001px]:size-[38px] cursor-pointer rounded-full border-transparent bg-transparent p-0 text-muted-foreground shadow-none hover:bg-primary/10 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-primary";

function scrollToDestination(section) {
  const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "instant"
    : "smooth";
  if (section.id === "inicio") {
    window.scrollTo({ top: 0, behavior });
  } else {
    section.scrollIntoView({ block: "start", behavior });
  }
}

export default function Header({
  locale = "pt-BR",
  name = "Fernanda",
  showAbout = true,
  showAwards,
}) {
  const { ui, navigateLocale } = useI18n();
  const [activeSection, setActiveSection] = useState("inicio");
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const reduceMotion = useReducedMotion();
  const headerRef = useRef(null);
  const menuButtonRef = useRef(null);
  const menuDestination = useRef(null);

  useEffect(() => {
    if (!menuOpen) {
      const destination = menuDestination.current;
      menuDestination.current = null;
      // The previous effect has unlocked the page and restored focusability.
      if (destination) {
        destination.focus({ preventScroll: true });
        scrollToDestination(destination);
      }
      return;
    }

    const bodyOverflow = document.body.style.overflow;
    const main = document.querySelector("main");
    const wasInert = main?.inert;
    document.body.style.overflow = "hidden";
    if (main) main.inert = true;

    const handleKey = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
      if (event.key !== "Tab") return;
      const controls = headerRef.current?.querySelectorAll("a[href], button");
      const visible = [...(controls || [])].filter(
        (control) =>
          control.getClientRects().length > 0 && !control.closest("[inert]"),
      );
      const first = visible[0];
      const last = visible.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    const desktop = window.matchMedia("(min-width: 1001px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setMenuOpen(false);
    };
    document.addEventListener("keydown", handleKey);
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      document.body.style.overflow = bodyOverflow;
      if (main) main.inert = wasInert;
      document.removeEventListener("keydown", handleKey);
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [menuOpen]);

  const scrollToSection = (id) => {
    const section = document.getElementById(id);
    if (!section) return;

    if (window.location.hash !== `#${id}`) {
      window.history.pushState(null, "", `#${id}`);
    }

    if (menuOpen) {
      menuDestination.current = section;
      setMenuOpen(false);
      return;
    }

    scrollToDestination(section);
  };

  useEffect(() => {
    const root = document.documentElement;
    let frame = 0;
    let floating = false;
    let active = "inicio";
    let stops = [];
    let pageEnd = 0;

    function updateActiveSection() {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const scrollTop = window.scrollY;
        const hasScrolled = scrollTop > (floating ? 24 : 72);
        if (floating !== hasScrolled) {
          floating = hasScrolled;
          setScrolled(hasScrolled);
        }
        const atPageEnd = hasScrolled && scrollTop >= pageEnd;
        const current =
          stops.findLast(({ top }) => atPageEnd || top <= scrollTop)?.id ??
          "inicio";
        if (active !== current) {
          active = current;
          setActiveSection(current);
        }
      });
    }

    function measureSections() {
      const scrollTop = window.scrollY;
      const inset =
        Number.parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
      pageEnd = root.scrollHeight - window.innerHeight - 1;
      stops = portfolioSections.flatMap(({ id }) => {
        const section = document.getElementById(id);
        if (!section) return [];
        const margin =
          Number.parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
        return [
          {
            id,
            top:
              section.getBoundingClientRect().top +
              scrollTop -
              inset -
              margin -
              2,
          },
        ];
      });
      updateActiveSection();
    }

    const layout = new ResizeObserver(measureSections);
    const main = document.getElementById("conteudo");
    if (main) layout.observe(main);
    measureSections();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    window.addEventListener("resize", measureSections);
    return () => {
      layout.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateActiveSection);
      window.removeEventListener("resize", measureSections);
    };
  }, []);

  const navLinks = (mobile = false) =>
    links
      .filter(
        ({ id }) =>
          (id !== "sobre" || showAbout) && (id !== "premios" || showAwards),
      )
      .map(({ id, label }) => (
        <a
          key={id}
          href={`#${id}`}
          aria-current={activeSection === id ? "location" : undefined}
          onClick={(event) => {
            if (
              event.metaKey ||
              event.ctrlKey ||
              event.shiftKey ||
              event.altKey ||
              event.button !== 0
            )
              return;
            event.preventDefault();
            scrollToSection(id);
          }}
          className={cn(
            "nav-link inline-flex min-h-[38px] items-center justify-center rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-primary motion-reduce:transition-none",
            activeSection === id && "nav-link-active",
            mobile &&
              "nav-link-mobile min-h-11 w-full justify-center px-4 py-2 text-center font-serif text-[clamp(1.6rem,5.5vw,3.5rem)] leading-tight font-normal tracking-tight [@media(max-height:500px)]:text-[1.6rem]",
          )}
        >
          {ui(label)}
        </a>
      ));

  const languageControl = (
    <Button asChild variant="ghost" className={iconClass}>
      <a
        href={locale === "en-US" ? "/" : "/en"}
        onClick={(event) => {
          const next = locale === "en-US" ? "pt-BR" : "en-US";
          rememberVisitorLocale(next);
          if (
            !event.ctrlKey &&
            !event.metaKey &&
            !event.shiftKey &&
            !event.altKey
          ) {
            event.preventDefault();
            setMenuOpen(false);
            navigateLocale(next);
          }
        }}
        hrefLang={locale === "en-US" ? "pt-BR" : "en-US"}
        aria-label={
          locale === "en-US" ? ui("Versão em português") : ui("English version")
        }
      >
        {locale === "en-US" ? "PT" : "EN"}
      </a>
    </Button>
  );

  return (
    <header
      ref={headerRef}
      data-menu-open={menuOpen ? "" : undefined}
      className={cn(
        "site-header fixed inset-x-0 top-0 z-50 text-foreground",
        scrolled && "site-header-scrolled",
      )}
    >
      <div className="site-header-inner relative z-10 shrink-0 transition-[background-color,backdrop-filter] duration-300 motion-reduce:transition-none">
        <Container className="flex items-center justify-between gap-2">
          <button
            type="button"
            className="site-logo relative inline-flex h-11 min-w-0 cursor-pointer items-center justify-center rounded-full border border-transparent px-1 text-foreground focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-primary"
            aria-label={ui("{0} — voltar ao início", { 0: name })}
            onClick={() => scrollToSection("inicio")}
          >
            <span
              className="site-logo-name block truncate leading-none"
              aria-hidden="true"
            >
              {name}
              <span className="text-primary">.</span>
            </span>
          </button>

          <div className="site-header-actions flex shrink-0 items-center">
            {languageControl}
            <Button
              type="button"
              variant="ghost"
              className={cn(
                iconClass,
                "site-menu-button aria-expanded:bg-transparent dark:hover:bg-transparent min-[1001px]:hidden",
              )}
              ref={menuButtonRef}
              aria-label={menuOpen ? ui("Fechar menu") : ui("Abrir menu")}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="relative size-[21px]" aria-hidden="true">
                <Menu
                  strokeWidth={3.5}
                  className={cn(
                    "absolute inset-0 size-[21px] transition-[opacity,transform] duration-200 motion-reduce:transition-none",
                    menuOpen
                      ? "rotate-45 scale-75 opacity-0"
                      : "rotate-0 scale-100 opacity-100",
                  )}
                />
                <X
                  strokeWidth={3.5}
                  className={cn(
                    "absolute inset-0 size-[21px] transition-[opacity,transform] duration-200 motion-reduce:transition-none",
                    menuOpen
                      ? "rotate-0 scale-100 opacity-100"
                      : "-rotate-45 scale-75 opacity-0",
                  )}
                />
              </span>
            </Button>
          </div>
        </Container>
      </div>

      <nav
        className="site-nav-desktop fixed left-1/2 z-20 hidden -translate-x-1/2 items-center rounded-full border p-0.5 whitespace-nowrap transition-colors min-[1001px]:flex motion-reduce:transition-none"
        aria-label={ui("Seções do portfólio")}
      >
        <div className="site-nav-links flex min-w-0 items-center gap-1">
          {navLinks()}
        </div>
      </nav>

      <AnimatePresence initial={false}>
        {menuOpen && (
          <motion.nav
            key="mobile-menu"
            id="mobile-navigation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: reduceMotion ? 0 : 0.28,
              ease: "easeInOut",
            }}
            className="site-nav-mobile fixed inset-x-0 bottom-0 flex flex-col overflow-y-auto overscroll-contain px-4 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))] backdrop-blur-[20px] min-[1001px]:hidden"
            aria-label={ui("Seções do portfólio")}
          >
            <motion.div
              initial={{ y: reduceMotion ? 0 : 10 }}
              animate={{ y: 0 }}
              exit={{ y: reduceMotion ? 0 : 6 }}
              transition={{
                duration: reduceMotion ? 0 : 0.28,
                ease: "easeOut",
              }}
              className="site-nav-mobile-links my-auto flex w-full shrink-0 flex-col items-center gap-1 sm:gap-4 [@media(max-height:500px)]:gap-0"
            >
              {navLinks(true)}
            </motion.div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
