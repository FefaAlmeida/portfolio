"use client";

import { Menu, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Container } from "@/components/portfolio/section";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/provider";
import { rememberVisitorLocale } from "@/i18n/visitor-locale";
import { portfolioNavigation as links } from "@/lib/sections";
import { cn } from "@/lib/utils";

const iconClass =
  "site-icon-button size-11 min-[1001px]:size-[38px] cursor-pointer rounded-full border-transparent bg-transparent p-0 text-muted-foreground shadow-none hover:bg-primary/10 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-primary";

export default function Header({
  locale = "pt-BR",
  name = "Fernanda",
  showAwards,
}) {
  const { ui, navigateLocale } = useI18n();
  const [activeSection, setActiveSection] = useState("inicio");
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const scrollAnimation = useRef(0);
  const reduceMotion = useReducedMotion();
  const headerRef = useRef(null);
  const menuButtonRef = useRef(null);
  const menuDestination = useRef(null);

  useEffect(() => {
    if (!menuOpen) {
      menuDestination.current?.focus({ preventScroll: true });
      menuDestination.current = null;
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

  useEffect(() => {
    const cancelScroll = () => cancelAnimationFrame(scrollAnimation.current);
    const cancelOnKey = (event) => {
      if (
        [
          "ArrowUp",
          "ArrowDown",
          "PageUp",
          "PageDown",
          "Home",
          "End",
          " ",
          "Escape",
          "Tab",
        ].includes(event.key)
      ) {
        cancelScroll();
      }
    };

    window.addEventListener("wheel", cancelScroll, { passive: true });
    window.addEventListener("touchstart", cancelScroll, { passive: true });
    window.addEventListener("pointerdown", cancelScroll, { passive: true });
    window.addEventListener("keydown", cancelOnKey);
    window.addEventListener("popstate", cancelScroll);

    return () => {
      cancelScroll();
      window.removeEventListener("wheel", cancelScroll);
      window.removeEventListener("touchstart", cancelScroll);
      window.removeEventListener("pointerdown", cancelScroll);
      window.removeEventListener("keydown", cancelOnKey);
      window.removeEventListener("popstate", cancelScroll);
    };
  }, []);

  const scrollToSection = (id) => {
    const section = document.getElementById(id);
    if (!section) return;

    cancelAnimationFrame(scrollAnimation.current);
    if (menuOpen) menuDestination.current = section;
    setMenuOpen(false);

    const start = window.scrollY;
    const headerHeight =
      document.querySelector(".site-header-inner")?.getBoundingClientRect()
        .height ?? 72;
    const maxScroll = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight,
    );
    const destination =
      id === "inicio"
        ? 0
        : section.getBoundingClientRect().top + start - headerHeight - 24;
    const target = Math.max(0, Math.min(destination, maxScroll));
    const distance = target - start;

    if (window.location.hash !== `#${id}`) {
      window.history.pushState(null, "", `#${id}`);
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.scrollTo({ top: target, behavior: "instant" });
      return;
    }

    const duration = Math.min(1800, Math.max(1000, Math.abs(distance) * 0.45));
    const startedAt = performance.now();
    const animate = (now) => {
      const progress = Math.min((now - startedAt) / duration, 1);
      // Quintic easing keeps both departure and arrival gentle.
      const eased =
        progress < 0.5 ? 16 * progress ** 5 : 1 - (-2 * progress + 2) ** 5 / 2;
      window.scrollTo({ top: start + distance * eased, behavior: "instant" });
      if (progress < 1)
        scrollAnimation.current = requestAnimationFrame(animate);
    };
    scrollAnimation.current = requestAnimationFrame(animate);
  };

  useEffect(() => {
    let frame = 0;
    let floating = false;
    const updateActiveSection = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const hasScrolled = window.scrollY > (floating ? 24 : 72);
        floating = hasScrolled;
        setScrolled(hasScrolled);
        const threshold = window.innerHeight * 0.38;
        const atPageEnd =
          hasScrolled &&
          window.scrollY + window.innerHeight >=
            document.documentElement.scrollHeight - 1;
        let current = "inicio";

        for (const link of links) {
          const section = document.getElementById(link.id);
          if (
            section &&
            (atPageEnd || section.getBoundingClientRect().top <= threshold)
          ) {
            current = link.id;
          }
        }

        setActiveSection(current);
      });
    };

    updateActiveSection();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    window.addEventListener("resize", updateActiveSection);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateActiveSection);
      window.removeEventListener("resize", updateActiveSection);
    };
  }, []);

  const navLinks = (mobile = false) =>
    links
      .filter(({ id }) => id !== "premios" || showAwards)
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
      <div className="site-header-inner relative z-10 shrink-0 transition-[background-color,border-color,backdrop-filter] duration-300 motion-reduce:transition-none">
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
