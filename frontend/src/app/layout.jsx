import {
  Geist,
  Geist_Mono,
  Great_Vibes,
  Playfair_Display,
} from "next/font/google";
import "./globals.css";
import "./portfolio.css";
import { headers } from "next/headers";
import PortfolioOpening from "@/components/portfolio/opening";
import VisitorLanguagePreference from "@/components/visitor-language-preference";
import { formatMessage } from "@/i18n/format";
import { I18nProvider } from "@/i18n/provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const signature = Great_Vibes({
  variable: "--font-signature",
  subsets: ["latin"],
  weight: "400",
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

export async function generateMetadata() {
  const locale = (await headers()).get("x-portfolio-locale") || "pt-BR";
  const ui = (text) => formatMessage(locale, text);
  return {
    metadataBase: new URL(
      process.env.PUBLIC_URL || "https://fernandagabriela.com",
    ),
    title: ui("Fernanda Gabriela | Portfólio"),
    description: ui(
      "Portfólio de Fernanda Gabriela, com formação técnica no SENAI e experiência em comunicação, liderança e gestão de projetos.",
    ),
  };
}

export default async function RootLayout({ children }) {
  const requestHeaders = await headers();
  const locale = requestHeaders.get("x-portfolio-locale") || "pt-BR";
  const admin = requestHeaders.get("x-portfolio-admin") === "true";
  return (
    <html
      lang={locale}
      suppressHydrationWarning
      data-portfolio={admin ? undefined : ""}
      data-portfolio-admin={admin ? "" : undefined}
      data-play-portfolio-opening={admin ? undefined : ""}
      className={`${geistSans.variable} ${geistMono.variable} ${playfair.variable} ${signature.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col">
        {!admin && <PortfolioOpening />}
        <I18nProvider locale={locale} root admin={admin}>
          {children}
          {!admin && <VisitorLanguagePreference />}
        </I18nProvider>
      </body>
    </html>
  );
}
