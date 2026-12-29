import { expect, test } from "@playwright/test";
import { openAdminNavigation, openAdminProjects } from "./admin-navigation";

test("admin has its own root, login origin, language and link to the public landing", async ({
  page,
}) => {
  const admin = "http://admin.localhost:3100/";
  await page.goto(admin);
  await expect(page).toHaveURL(admin);
  await expect(
    page.getByRole("heading", { name: "Bem-vinda de volta" }),
  ).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByLabel("E-mail", { exact: true }).fill("editor@example.com");
  await page.getByLabel("Senha", { exact: true }).fill("browser-test-password");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Início", exact: true }),
  ).toBeVisible();
  const logo = page.getByRole("img", { name: "Portfólio", exact: true });
  await expect(logo.locator("use")).toHaveAttribute(
    "href",
    "/portfolio-monogram.svg#monogram",
  );
  const brandBounds = await page.locator(".admin-sidebar-brand").boundingBox();
  const logoBounds = await logo.boundingBox();
  expect(logoBounds.x + logoBounds.width / 2).toBeCloseTo(
    brandBounds.x + brandBounds.width / 2,
    0,
  );
  await openAdminNavigation(page);
  const translations = page.getByRole("button", {
    name: "Traduções e orçamento",
    exact: true,
  });
  const language = page.getByLabel("Idioma da interface");
  await expect(translations).toBeVisible();
  await expect(language).toBeVisible();
  const buttonBounds = await translations.boundingBox();
  const selectBounds = await language.boundingBox();
  expect(buttonBounds.x).toBeCloseTo(selectBounds.x);
  expect(buttonBounds.width).toBeCloseTo(selectBounds.width);
  const textStart = (element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return range.getBoundingClientRect().left;
  };
  const label = page.getByText("Idioma da interface", { exact: true });
  const buttonTextStart = await translations.evaluate(textStart);
  expect(await label.evaluate(textStart)).toBeCloseTo(buttonTextStart);
  await expect(language).toHaveCSS("appearance", "none");
  const selectedTextStart = await language.evaluate(
    (select) =>
      select.getBoundingClientRect().left +
      select.clientLeft +
      Number.parseFloat(getComputedStyle(select).paddingLeft),
  );
  expect(selectedTextStart).toBeCloseTo(buttonTextStart);
  await expect(
    page.getByRole("link", { name: "Ver site", exact: true }),
  ).toHaveAttribute("href", "http://localhost:3100/#inicio");
  await openAdminProjects(page);
  await openAdminNavigation(page);
  await language.selectOption("en-US");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en-US");
  await expect(
    page.getByRole("heading", { name: "Home", exact: true }),
  ).toBeVisible();
  await page.goto("http://localhost:3100/admin");
  await expect(page).toHaveURL(admin);
  await page.goto("http://localhost:3100/");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(
    page.getByRole("heading", { name: "Projects", exact: true }),
  ).toHaveCount(0);
});
