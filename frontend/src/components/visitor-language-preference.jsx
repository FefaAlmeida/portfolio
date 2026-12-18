"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useI18n } from "@/i18n/provider";
import { readVisitorLocale } from "@/i18n/visitor-locale";

export default function VisitorLanguagePreference() {
  const pathname = usePathname();
  const { navigateLocale } = useI18n();
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    if (pathname === "/" && readVisitorLocale() === "en-US") {
      navigateLocale("en-US", { replace: true });
    }
  }, [navigateLocale, pathname]);

  return null;
}
