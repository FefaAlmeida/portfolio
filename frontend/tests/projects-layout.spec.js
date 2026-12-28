import { expect, test } from "@playwright/test";

test("published projects use a responsive grid on the black portfolio", async ({
  page,
}, info) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const section = page.locator("#projetos");
  await section.scrollIntoViewIfNeeded();
  const cards = section.locator(".work-card");
  const count = await cards.count();
  expect(count).toBeGreaterThanOrEqual(4);
  const mobile = info.project.name === "mobile";
  const [first, second, third] = await Promise.all(
    [0, 1, 2].map((index) => cards.nth(index).boundingBox()),
  );
  expect(third.y).toBeGreaterThan(second.y);
  if (mobile) {
    expect(second.x).toBe(first.x);
    expect(second.y).toBeGreaterThan(first.y);
  } else {
    expect(second.x).toBeGreaterThan(first.x);
    expect(second.y).toBe(first.y);
    expect(third.x).toBe(first.x);
  }
  await expect(
    section.getByRole("button", { name: /Próximo projeto|Projeto anterior/ }),
  ).toHaveCount(0);
  const firstCard = section.getByRole("button", {
    name: "Ver detalhes de Lector Hub",
    exact: true,
  });
  const cardAction = firstCard.locator(".work-card-action");
  const luminarCover = section
    .getByRole("button", { name: "Ver detalhes de Luminar", exact: true })
    .locator(".work-cover");
  await expect(luminarCover).toHaveCSS(
    "background-color",
    "rgb(244, 238, 225)",
  );
  await expect(luminarCover.locator("img")).toHaveCSS("max-height", "82%");
  if (mobile) {
    await expect(cardAction).toBeHidden();
    await expect(firstCard).toBeVisible();
  } else {
    await page.mouse.move(0, 0);
    await expect(cardAction).toHaveCSS("opacity", "0");
    await firstCard.hover();
    await expect(cardAction).toHaveText("Ver projeto");
    await expect(cardAction).toHaveCSS("opacity", "1");
    await expect(cardAction).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await page.mouse.move(0, 0);
    await firstCard.focus();
    await expect(cardAction).toHaveCSS("opacity", "1");
  }
  await expect(section).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await section
    .getByRole("button", { name: "Ver detalhes de Lector Hub", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveCSS("background-color", "rgb(16, 16, 20)");
  const image = dialog.locator(".work-media-frame").first();
  await expect(image).toHaveCSS("aspect-ratio", "16 / 9");
  const code = dialog.getByRole("link", { name: "Ver código", exact: true });
  await code.scrollIntoViewIfNeeded();
  await expect(code).toHaveCSS("background-color", "rgb(255, 255, 255)");
  if (!mobile) {
    await code.hover();
    await expect(code).toHaveCSS("background-color", "rgb(255, 195, 224)");
    await page.mouse.move(0, 0);
  }
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await dialog.locator(".work-modal-scroll").evaluate((el) => {
    el.scrollTop = 0;
  });
  await page.screenshot({ path: info.outputPath("modal-dark.png") });
  await dialog.getByRole("button", { name: "Fechar", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("project cards reveal when scrolling past or through the introduction", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");

  const section = page.locator("#projetos");
  const intro = section.locator('[data-projects-intro] [aria-hidden="true"]');
  const card = section.locator(".work-card").first();
  const reveal = (element) =>
    element.evaluate((target) => {
      target.scrollIntoView({ block: "center", behavior: "instant" });
    });

  await expect(intro).toHaveAttribute("data-typewriting", "pending");
  await expect(card).toHaveAttribute("data-reveal", "pending");
  await expect(card).toBeHidden();

  const lastCard = section.locator(".work-card").last();
  await reveal(lastCard);
  await expect(intro).toHaveAttribute("data-typewriting-skipped", "");
  await expect(lastCard).toHaveCSS("animation-name", "project-card-enter", {
    timeout: 10000,
  });
  await expect(lastCard).toHaveCSS("opacity", "1");

  await page.evaluate(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await expect(intro).toHaveAttribute("data-typewriting", "pending");
  await expect(card).toHaveAttribute("data-reveal", "pending");
  await reveal(intro);
  await expect(intro).toHaveAttribute("data-typewriting", "playing");
  await expect(card).toBeHidden();
  await expect(intro).toHaveAttribute("data-typewriting-complete", "", {
    timeout: 10000,
  });
  await reveal(card);
  await expect(card).toHaveCSS("animation-name", "project-card-enter");
  await expect(card).toHaveCSS("opacity", "1");
});

test("the menu types the projects introduction before revealing cards", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  if (info.project.name === "mobile") {
    await page.getByRole("button", { name: "Abrir menu" }).click();
  }
  await page.getByRole("link", { name: "Projetos", exact: true }).click();

  const section = page.locator("#projetos");
  const intro = section.locator('[data-projects-intro] [aria-hidden="true"]');
  await expect(page).toHaveURL(/#projetos$/);
  await expect(intro).toBeInViewport({ ratio: 0.35 });
  const letters = intro.locator('[style*="--char-index"]');
  await expect(letters.first()).toHaveCSS("opacity", "1");
  await expect(letters.last()).toHaveCSS("opacity", "0");
  const card = section.locator(".work-card").first();
  await expect(card).toBeHidden();
  await expect(intro).toHaveAttribute("data-typewriting-complete", "", {
    timeout: 10000,
  });
  await expect(letters.last()).toHaveCSS("opacity", "1");
  await expect(card).toBeVisible();
  await expect(card).toHaveCSS("opacity", "1");

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(intro).toHaveAttribute("data-typewriting", "pending");
});
