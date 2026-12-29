import { expect, test } from "@playwright/test";
import {
  clickAdminNavigation,
  openAdminNavigation,
  openAdminProjects,
} from "./admin-navigation";
import { completeReview } from "./review-helper";

async function login(page) {
  await page.goto("/admin");
  await page.getByLabel("E-mail", { exact: true }).fill("editor@example.com");
  await page.getByLabel("Senha", { exact: true }).fill("browser-test-password");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Início", exact: true }),
  ).toBeVisible();
}
test("English public route and admin interface keep their language after reload", async ({
  page,
}) => {
  await page.goto("/en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en-US");
  await expect(
    page.getByRole("heading", { name: "Technology projects", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "About me", exact: true }),
  ).toBeVisible();
  await login(page);
  await openAdminNavigation(page);
  await page.getByLabel("Idioma da interface").selectOption("en-US");
  await expect(
    page.getByRole("heading", { name: "Home", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en-US");
  await expect(
    page.getByRole("heading", { name: "Home", exact: true }),
  ).toBeVisible();
  const settings = page.getByRole("button", {
    name: "Translations and budget",
    exact: true,
  });
  await clickAdminNavigation(page, settings);
  await expect(
    page.getByRole("heading", { name: "Translation settings" }),
  ).toBeVisible();
  const glossary = page.getByLabel("Glossary");
  await glossary.fill("Keep MatMov unchanged.");
  await page.getByRole("button", { name: "Save glossary" }).click();
  await expect(
    page.getByText("Glossary saved.", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await clickAdminNavigation(page, settings);
  await expect(glossary).toHaveValue("Keep MatMov unchanged.");
});

test("reopening an item created in English loads the Portuguese draft", async ({
  page,
}, info) => {
  await login(page);
  await clickAdminNavigation(
    page,
    page.getByRole("button", { name: "Experiência", exact: true }),
  );
  await page.getByRole("button", { name: "Nova experiência" }).click();
  await page.getByRole("button", { name: "English", exact: true }).click();
  const title = page.getByRole("textbox", { name: "Título", exact: true });
  const english = `English original ${info.project.name}`;
  const portuguese = `Versão em português ${info.project.name}`;
  const save = page.getByRole("button", { name: "Salvar", exact: true });
  await title.fill(english);
  await save.click();
  await completeReview(page);
  await page.getByRole("button", { name: "Português", exact: true }).click();
  await title.fill(portuguese);
  await save.click();
  await completeReview(page);
  await page.reload();
  await clickAdminNavigation(
    page,
    page.getByRole("button", { name: "Experiência", exact: true }),
  );
  await page
    .getByRole("button", { name: `Editar ${portuguese}`, exact: true })
    .click();
  await expect(title).toHaveValue(portuguese);
  await page.getByRole("button", { name: "English", exact: true }).click();
  await expect(title).toHaveValue(english);
  await page.getByRole("button", { name: "Voltar", exact: true }).click();
  await page.getByRole("button", { name: `Deletar ${english}` }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Excluir", exact: true })
    .click();
  await expect(page.getByText("Item excluído.", { exact: true })).toBeVisible();
});
test("manual English changes are preserved and stale translations keep the previous publication", async ({
  page,
}, info) => {
  await login(page);
  await clickAdminNavigation(
    page,
    page.getByRole("button", { name: "Experiência", exact: true }),
  );
  await page
    .getByRole("button", { name: "Nova experiência", exact: true })
    .click();
  const title = `i18n ${info.project.name}`;
  await page.getByRole("textbox", { name: "Título", exact: true }).fill(title);
  await page
    .getByRole("combobox", { name: "Visibilidade" })
    .selectOption("publico");
  await page
    .getByRole("textbox", { name: "Descrição", exact: true })
    .fill("Texto original");
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await completeReview(page);
  await expect(page.locator(".admin-notice")).toHaveText("Item salvo.");
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Descrição", exact: true })
    .fill("My English adjustment");
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await completeReview(page);
  await expect(page.locator(".admin-notice")).toHaveText("Item salvo.");
  await page.getByRole("button", { name: "Português", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: "Descrição", exact: true }),
  ).toHaveText("Texto original");
  await page
    .getByRole("textbox", { name: "Descrição", exact: true })
    .fill("Texto atualizado");
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.locator(".admin-notice")).toContainText("Rascunho salvo");
  const published = await (await page.request.get("/api/experiencias")).json();
  expect(
    published.find((item) => item.titulo === title).descricao.content[0]
      .content[0].text,
  ).toBe("Texto original");
  const dialog = page.getByRole("dialog", {
    name: "Revisar traduções",
    exact: true,
  });
  await expect(
    dialog.getByText("My English adjustment", { exact: true }),
  ).toBeVisible();
  await dialog
    .getByRole("button", { name: "Manter anterior", exact: true })
    .click();
  await dialog
    .getByRole("button", {
      name: "Concluir e publicar nos dois idiomas",
      exact: true,
    })
    .click();
  await expect(dialog).toHaveCount(0);
  const updated = await (await page.request.get("/api/experiencias")).json();
  expect(
    updated.find((item) => item.titulo === title).descricao.content[0]
      .content[0].text,
  ).toBe("Texto atualizado");
  const id = updated.find((item) => item.titulo === title).id;
  const session = await (await page.request.get("/api/auth/session")).json();
  const current = await (
    await page.request.get(`/api/admin/experiencias/${id}`)
  ).json();
  const removed = await page.request.delete(`/api/admin/experiencias/${id}`, {
    headers: { origin: "http://localhost:3100", "x-csrf-token": session.csrf },
    data: { revision: current.revision },
  });
  expect(removed.ok()).toBe(true);
});
test("translation failure keeps the editor contents and allows retry", async ({
  page,
}) => {
  await login(page);
  await openAdminProjects(page);
  await page.locator(".admin-list .item-title").first().click();
  await page
    .getByRole("textbox", { name: "Título", exact: true })
    .fill("Unsaved translation test");
  await page.route("**/api/admin/projetos/*", async (route) => {
    if (route.request().method() === "PUT")
      await route.fulfill({
        status: 503,
        json: { error: "Tradução indisponível ou inválida. Tente novamente." },
      });
    else await route.continue();
  });
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.locator(".admin-error")).toContainText(
    "Tradução indisponível",
  );
  await expect(
    page.getByRole("textbox", { name: "Título", exact: true }),
  ).toHaveValue("Unsaved translation test");
  await expect(
    page.getByRole("button", { name: "Salvar", exact: true }),
  ).toBeEnabled();
});
