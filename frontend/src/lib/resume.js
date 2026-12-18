export function resumeUrl(locale, content) {
  return locale === "en-US" ? content.resumeEnUrl : content.resumePtUrl;
}
