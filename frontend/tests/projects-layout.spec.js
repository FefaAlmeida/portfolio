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

test("project cards stay visible when scrolling reverses or skips the heading", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");

  const section = page.locator("#projetos");
  const title = section.getByRole("heading", { level: 2 });
  const titleLetter = title.locator(".hero-name-letter").first();
  const intro = section.locator(".section-reveal-intro");
  const letter = intro.locator("span").first();
  const card = section.locator(".work-card").first();
  const reveal = (element) =>
    element.evaluate((target) => {
      target.scrollIntoView({ block: "center", behavior: "instant" });
    });

  await expect(title).toHaveAttribute("data-reveal", "pending");
  await expect(intro).toHaveAttribute("data-reveal", "pending");
  await expect(card).toHaveAttribute("data-reveal", "pending");
  await expect(card).toHaveCSS("opacity", "1");

  const lastCard = section.locator(".work-card").last();
  await reveal(lastCard);
  await expect(lastCard).toHaveCSS("animation-name", "project-card-enter");
  await expect(lastCard).toHaveCSS("opacity", "1");
  await expect(title).toHaveAttribute("data-reveal", "pending");

  await page.evaluate(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await expect(card).toHaveAttribute("data-reveal", "pending");
  const frames = await card.evaluate(async (element) => {
    const started = new Promise((resolve) => {
      element.addEventListener("animationstart", resolve, { once: true });
    });
    element.scrollIntoView({ block: "center", behavior: "instant" });
    await started;
    const entrance = element
      .getAnimations()
      .find((animation) => animation.animationName === "project-card-enter");
    entrance.currentTime = 0;
    const start = getComputedStyle(element);
    const initial = {
      opacity: Number(start.opacity),
      offset: new DOMMatrixReadOnly(start.transform).m42,
    };
    const samples = [];
    for (const top of [20, -20, 20, -20, 20]) {
      window.scrollBy({ top, behavior: "instant" });
      await new Promise((resolve) => requestAnimationFrame(resolve));
      samples.push({
        sameAnimation: element.getAnimations().includes(entrance),
        opacity: Number(getComputedStyle(element).opacity),
      });
    }
    return { initial, samples };
  });
  expect(frames.initial.opacity).toBeCloseTo(0.88);
  expect(frames.initial.offset).toBeCloseTo(8);
  for (const sample of frames.samples) {
    expect(sample.sameAnimation).toBe(true);
    expect(sample.opacity).toBeGreaterThanOrEqual(0.88);
  }
  await expect(card).toHaveCSS("opacity", "1");
  await reveal(title);
  await expect(titleLetter).toHaveCSS("animation-name", "section-letter-enter");
  await expect(letter).toHaveCSS("animation-name", "section-letter-enter");

  await page.evaluate(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await expect(card).toHaveAttribute("data-reveal", "pending");
  await reveal(title);
  await expect(titleLetter).toHaveCSS("animation-name", "section-letter-enter");
  await expect(letter).toHaveCSS("animation-name", "section-letter-enter");
  await reveal(card);
  await expect(card).toHaveCSS("animation-name", "project-card-enter");
  await expect(card).toHaveCSS("opacity", "1");
});
