import { expect, test } from "@playwright/test";

test("project cards accept the first click after the browser loads the controls", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const scripts = Promise.withResolvers();
  await page.route("**/_next/static/**", async (route) => {
    if (route.request().resourceType() === "script") await scripts.promise;
    await route.continue();
  });

  const card = page.getByRole("button", {
    name: "Ver detalhes de Wisen",
    exact: true,
  });
  try {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(card).toBeDisabled();
  } finally {
    scripts.resolve();
  }
  await card.click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("project modal shows its cover, narrative and demo profile layout", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Ver detalhes de Lector Hub", exact: true })
    .click();
  const modal = page.getByRole("dialog");
  await expect(
    modal.getByRole("heading", { name: "Lector Hub", exact: true }),
  ).toBeVisible();
  const cover = modal.getByRole("img", { name: "Capa de Lector Hub" });
  await expect(cover).toBeVisible();
  await expect
    .poll(() => cover.evaluate((img) => img.naturalWidth))
    .toBeGreaterThan(0);
  await expect(
    modal.getByRole("heading", { name: /O problema|A solução|Meu papel/ }),
  ).toHaveCount(0);
  await expect(
    modal.getByText(
      /^No Lector Hub, coordenei o projeto e trabalhei como desenvolvedora full-stack/,
    ),
  ).toBeVisible();
  await expect(
    modal.getByRole("heading", { name: "Lector Hub", exact: true }),
  ).toHaveCSS("text-align", "center");
  await expect(
    modal.getByRole("heading", { name: "Funcionalidades", exact: true }),
  ).toHaveCount(0);
  for (const name of ["Os bibliotecários podem:", "Os leitores podem:"]) {
    await expect(modal.getByRole("heading", { name, exact: true })).toHaveCSS(
      "text-align",
      "left",
    );
  }
  await modal.locator(".project-features").scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("project-modal.png") });
  await page.keyboard.press("Escape");
  await expect(modal).toHaveCount(0);
});

test("single profile shows full-width bullets and its profile heading", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Ver detalhes de Snack Point", exact: true })
    .click();
  const section = page.getByRole("dialog").locator(".project-features");
  await expect(section.locator("h4")).toBeVisible();
  await expect(section.locator("h4")).toHaveCount(1);
  await expect(section.locator("ul")).toHaveCount(1);
  await expect(section.locator("li")).toHaveCount(6);
  const width = await section.evaluate((el) => ({
    section: el.clientWidth,
    list: el.querySelector("ul").clientWidth,
  }));
  expect(width.list).toBe(width.section);
  await section.locator("li").last().scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("single-profile.png") });
});
