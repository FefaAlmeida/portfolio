import { cache } from "react";

export const apiBase = () => process.env.API_URL || "http://127.0.0.1:3001";
export const publicContentOrigin = () =>
  process.env.NODE_ENV === "development"
    ? process.env.PORTFOLIO_PUBLIC_CONTENT_URL?.trim().replace(/\/+$/, "")
    : undefined;

export const publicMediaBase = "/api/published-media";

export async function publicContent(kind, locale = "pt-BR") {
  const origin = publicContentOrigin();
  const response = await fetch(
    `${origin || apiBase()}/api/${kind}?locale=${encodeURIComponent(locale)}`,
    {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    },
  );
  if (!response.ok) throw new Error("Conteúdo temporariamente indisponível.");
  if (!origin) return response.json();
  return JSON.parse(await response.text(), (_key, value) =>
    typeof value === "string" && value.startsWith("/api/media/")
      ? `${publicMediaBase}/${value.slice("/api/media/".length)}`
      : value,
  );
}

export const englishReadiness = cache(() =>
  publicContent("i18n/ready", "en-US"),
);
