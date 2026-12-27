export function resumeUrl(locale, content) {
  const key = locale === "en-US" ? "resumeEn" : "resumePt";
  return content[`${key}Id`]
    ? `${content.mediaBase || "/api/media"}/${content[`${key}Id`]}`
    : content[`${key}Url`];
}
