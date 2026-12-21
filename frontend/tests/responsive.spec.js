import { expect, test } from "@playwright/test";

test("the landing page fits narrow phones, tablets and desktop in both languages", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of ["/", "/en"]) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);

    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [768, 1024],
      [1024, 768],
      [1440, 900],
    ]) {
      await page.setViewportSize({ width, height });
      const layout = await page.evaluate(() => {
        const bounds = (selector) =>
          document.querySelector(selector).getBoundingClientRect();
        return {
          documentWidth: document.documentElement.scrollWidth,
          viewportWidth: document.documentElement.clientWidth,
          greetingBottom: bounds(".hero-greeting").bottom,
          portraitTop: bounds(".hero-portrait-frame").top,
          portraitRight: bounds(".hero-portrait-frame").right,
          nameLeft: bounds(".hero-name").left,
        };
      });
      expect(layout.documentWidth).toBe(layout.viewportWidth);
      if (width < 960) {
        expect(layout.greetingBottom).toBeLessThanOrEqual(layout.portraitTop);
      }
      if (width === 568) {
        expect(layout.portraitRight).toBeLessThan(layout.nameLeft);
      }
    }
  }
});

test("the landscape menu and project dialog fit a short viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");

  await page.getByRole("button", { name: "Abrir menu" }).click();
  const menu = page.locator("#mobile-navigation");
  await expect(menu).toBeVisible();
  await menu.getByRole("link", { name: "Projetos", exact: true }).click();
  await expect(menu).toHaveCount(0);
  await expect(page).toHaveURL(/#projetos$/);

  const project = page.locator("#projetos .work-card").first();
  await project.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const overflow = await dialog.evaluate((element) => {
    const scroll = element.querySelector(".work-modal-scroll");
    return {
      horizontal: scroll.scrollWidth > scroll.clientWidth,
      vertical: scroll.scrollHeight > scroll.clientHeight,
    };
  });
  expect(overflow).toEqual({ horizontal: false, vertical: true });
  await dialog.getByRole("button", { name: "Fechar", exact: true }).click();
  await expect(project).toBeFocused();
});
