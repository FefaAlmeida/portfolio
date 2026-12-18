import { formatMessage } from "./format";

const sources = {
  skipContent: "Pular para o conteúdo",
  unavailable:
    "Parte do conteúdo está temporariamente indisponível. Tente novamente em instantes.",
  seeAwards: "Ver prêmios",
  awards: "Prêmios",
  viewProject: "Ver projeto",
  sourceCode: "Ver código fonte ↗",
  visitPlatform: "Visitar plataforma ↗",
  credential: "Ver credencial",
};
export const t = (locale) =>
  Object.fromEntries(
    Object.entries(sources).map(([key, value]) => [
      key,
      Array.isArray(value)
        ? value.map((text) => formatMessage(locale, text))
        : formatMessage(locale, value),
    ]),
  );
