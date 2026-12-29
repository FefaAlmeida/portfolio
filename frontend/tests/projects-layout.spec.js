import { expect, test } from "@playwright/test";

test("published projects use a responsive grid on the black portfolio", async ({
  page,
}, info) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#projetos");
  const section = page.locator("#projetos");
  const cards = section.locator(".work-card");
  await expect(cards.nth(3)).toBeAttached();
  await expect(section.locator(".work-card:nth-child(-n+4) h3")).toHaveText([
    "Wisen",
    "Lector Hub",
    "Luminar",
    "Snack Point",
  ]);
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
  if (mobile) {
    await dialog.getByRole("button", { name: "Fechar", exact: true }).click();
  } else {
    await page.keyboard.press("Escape");
  }
  await expect(dialog).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("the invitation types in the final scene and cards reveal at the projects anchor", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  for (const [path, title] of [
    ["/", "Projetos de tecnologia"],
    ["/en", "Technology projects"],
  ]) {
    await page.goto(`${path}#projetos`);
    const section = page.getByRole("region", { name: title, exact: true });
    const firstCard = section.locator(".work-card").first();
    const intro = page.locator(
      '#sobre [data-projects-intro] [aria-hidden="true"]',
    );
    await expect(section.locator("[data-projects-intro]")).toHaveCount(0);
    await expect(firstCard).toBeInViewport();
    await expect(firstCard).toHaveCSS("opacity", "1");
    await expect(intro).toHaveAttribute("data-typewriting", "pending");

    await page.keyboard.press("PageUp");
    const finalScene = page.locator('#sobre article[aria-hidden="false"]');
    await expect(finalScene.getByRole("heading", { name: title })).toHaveCount(
      1,
    );
    const arrow = finalScene.locator("[data-projects-arrow]");
    await expect(arrow).toHaveAttribute("data-projects-arrow", "drawn");
    if (info.project.name === "mobile") {
      const tip = await arrow
        .locator("path")
        .first()
        .evaluate((path) => {
          const { x, y } = path.getPointAtLength(path.getTotalLength());
          return { x, y };
        });
      expect(tip.x).toBeGreaterThan(0);
      expect(tip.x).toBeLessThan(tip.y);
      expect(tip.y).toBeGreaterThan(25);
    }
    await expect(intro).toHaveAttribute("data-typewriting", "playing");
    await expect(finalScene.locator("[data-projects-intro]")).toBeInViewport();
    await expect(intro).toHaveAttribute("data-typewriting-complete");
    await page.keyboard.press("PageDown");
    await expect(firstCard).toBeInViewport();
    await page.keyboard.press("PageUp");
    await expect(finalScene.locator("[data-projects-intro]")).toBeInViewport();
    await expect(intro).toHaveAttribute("data-typewriting-complete");
    await expect(intro.locator("[style*='--char-index']").last()).toHaveCSS(
      "opacity",
      "1",
    );
  }
});

test("project navigation skips directly to the cards", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const section = page.locator("#projetos");
  const card = section.locator(".work-card").first();
  await page.getByRole("link", { name: "Conheça meus projetos" }).click();
  await expect(page).toHaveURL(/#projetos$/);
  await expect(card).toBeInViewport();
  await expect(card).toHaveCSS("opacity", "1");

  await page.goto("/");
  if (info.project.name === "mobile") {
    await page.getByRole("button", { name: "Abrir menu" }).click();
    await page.locator('#mobile-navigation a[href="#projetos"]').click();
    await expect(section).toBeFocused();
  } else {
    await page.getByRole("link", { name: "Projetos", exact: true }).click();
  }
  await expect(page).toHaveURL(/#projetos$/);
  await expect(card).toBeInViewport();
  await expect(card).toHaveCSS("opacity", "1");
});

test("the public project grid fits the reference viewports below the navbar", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop");
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, height] of [
    [1912, 905],
    [1440, 900],
    [1344, 841],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/#projetos");
    const section = page.locator("#projetos");
    await expect(section.locator(".work-card").nth(3)).toBeAttached();
    await expect
      .poll(() =>
        section.evaluate((panel) => {
          const inset = Number.parseFloat(
            getComputedStyle(document.documentElement).scrollPaddingTop,
          );
          return [
            ...panel.querySelectorAll(".work-card:nth-child(-n+4)"),
          ].every((card) => {
            const { top, bottom } = card.getBoundingClientRect();
            return top >= inset - 1 && bottom <= window.innerHeight + 1;
          });
        }),
      )
      .toBe(true);
  }
});

test("a short projects panel scrolls internally and returns to the last About scene", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "mobile");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 420 });
  await page.goto("/en#projetos");
  const projects = page.locator("#projetos");
  const lastCard = projects.locator(".work-card").nth(3);
  await expect(lastCard).toBeEnabled();
  await expect(lastCard).not.toBeInViewport({ ratio: 0.95 });
  const pageTop = await page.evaluate(() => window.scrollY);
  await page.keyboard.press("PageDown");
  await expect(lastCard).toBeInViewport({ ratio: 0.98 });
  expect(await page.evaluate(() => window.scrollY)).toBe(pageTop);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );

  await page.keyboard.press("PageUp");
  await expect.poll(() => projects.evaluate((el) => el.scrollTop)).toBe(0);
  await page.keyboard.press("PageUp");
  await expect(page.locator("#sobre article").last()).toBeInViewport({
    ratio: 0.98,
  });
});
