export function scrollToAboutStep(about, step) {
  return about.locator("[style*='--step-gaps']").evaluate((rail, step) => {
    const story = rail.firstElementChild;
    const inset = Number.parseFloat(getComputedStyle(story).top);
    const { top, height } = rail.getBoundingClientRect();
    const gaps = Number(rail.style.getPropertyValue("--step-gaps"));
    const distance = height - story.getBoundingClientRect().height;
    const preview = story.closest("[data-portfolio-preview-scroll]");
    const scrollTop = preview
      ? preview.getBoundingClientRect().top + preview.clientTop
      : 0;
    (preview ?? window).scrollBy({
      top: top - scrollTop - inset + (distance * step) / gaps,
      behavior: "instant",
    });
  }, step);
}
