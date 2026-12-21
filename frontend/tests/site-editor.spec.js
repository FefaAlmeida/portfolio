import { expect, test } from "@playwright/test";
import { completeReview } from "./review-helper";

async function resetSite({ request }) {
  const response = await request.post(
    "http://127.0.0.1:3101/__test__/reset-site",
    {
      headers: {
        authorization: "Bearer browser-test-only-token-32-characters",
      },
    },
  );
  expect(response.status()).toBe(204);
}

test.beforeEach(resetSite);
// Restore both languages and pending reviews even when the editor test fails.
test.afterEach(resetSite);

test("uploads a portfolio portrait and a downloadable résumé from the panel", async ({
  page,
  request,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/admin");
  await page.getByLabel("E-mail", { exact: true }).fill("editor@example.com");
  await page.getByLabel("Senha", { exact: true }).fill("browser-test-password");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  const tabs = page.getByRole("navigation", { name: "Seções do portfólio" });
  const save = page.getByRole("button", { name: "Salvar", exact: true });

  await tabs.getByRole("button", { name: "Início", exact: true }).click();
  await page
    .getByLabel("Retrato de apresentação")
    .setInputFiles("public/foto_perfil.jpeg");
  await expect(page.locator(".file-preview img")).toHaveAttribute(
    "src",
    /^\/api\/media\//,
  );
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(
    page.getByRole("dialog").locator(".hero-portrait-frame img"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Fechar prévia" }).click();
  await save.click();
  await expect(page.locator(".admin-notice")).toHaveText("Textos salvos.");

  await tabs.getByRole("button", { name: "Formação e idiomas" }).click();
  await page
    .getByLabel("Foto da formação")
    .setInputFiles("public/foto_perfil.jpeg");
  await expect(page.locator(".file-preview img")).toHaveAttribute(
    "src",
    /^\/api\/media\//,
  );
  await save.click();
  await expect(page.locator(".admin-notice")).toHaveText("Textos salvos.");

  await tabs.getByRole("button", { name: "Contato", exact: true }).click();
  await page
    .getByLabel("PDF do currículo em português")
    .setInputFiles("public/fernanda-gabriela-curriculo.pdf");
  await expect(
    page.getByRole("link", { name: "Ver arquivo enviado ↗" }),
  ).toHaveAttribute("href", /^\/api\/media\//);
  await save.click();
  await expect(page.locator(".admin-notice")).toHaveText("Textos salvos.");

  await page.goto("/");
  const portrait = page.locator(".hero-portrait-frame img");
  await expect(portrait).toHaveAttribute("src", /^\/api\/media\//);
  expect((await request.get(await portrait.getAttribute("src"))).ok()).toBe(
    true,
  );
  await expect(page.locator("#educacao img")).toHaveAttribute(
    "src",
    /^\/api\/media\//,
  );
  const resume = page.locator("#inicio a[download]");
  await expect(resume).toHaveAttribute("href", /^\/api\/media\//);
  await expect(page.locator("#contato a[download]")).toHaveAttribute(
    "href",
    await resume.getAttribute("href"),
  );
  const response = await request.get(await resume.getAttribute("href"));
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toContain("application/pdf");
});

test("site sections share navigation, publish rich text, and protect unsaved edits", async ({
  page,
}, info) => {
  const name = `Nome de teste ${info.project.name}`;
  const story = `Minha história em destaque ${info.project.name}.`;
  await page.goto("/admin");
  await page.getByLabel("E-mail", { exact: true }).fill("editor@example.com");
  await page.getByLabel("Senha", { exact: true }).fill("browser-test-password");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  const tabs = page.locator(".admin-tabs");
  await expect(tabs.getByRole("button")).toHaveText([
    "Início",
    "Sobre",
    "Projetos",
    "Experiência",
    "Competências",
    "Formação e idiomas",
    "Contato",
  ]);
  await tabs.getByRole("button", { name: "Início", exact: true }).click();
  await page.getByRole("textbox", { name: "Nome", exact: true }).fill(name);
  await tabs.getByRole("button", { name: "Sobre", exact: true }).click();
  await expect(
    page.getByRole("alertdialog", { name: "Descartar as alterações?" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: "Nome", exact: true }),
  ).toHaveValue(name);
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.locator(".admin-notice")).toHaveText("Textos salvos.");
  await tabs.getByRole("button", { name: "Sobre", exact: true }).click();
  const editor = page.getByRole("textbox", {
    name: "Texto sobre mim",
    exact: true,
  });
  await editor.press("ControlOrMeta+a");
  await editor.press("Backspace");
  await editor.pressSequentially(story);
  await expect(
    page.getByRole("button", { name: "Salvar", exact: true }),
  ).toBeEnabled();
  await expect(editor).toHaveText(story);
  await editor.press("ControlOrMeta+a");
  const bold = page.getByRole("button", { name: "Negrito", exact: true });
  if ((await bold.getAttribute("aria-pressed")) !== "true") await bold.click();
  await page
    .getByRole("button", { name: "Alinhamento do texto", exact: true })
    .click();
  await page
    .getByRole("menuitemradio", { name: "Justificar", exact: true })
    .click();
  await expect(editor.locator("p").filter({ hasText: story })).toHaveCSS(
    "text-align",
    "justify",
  );
  await expect(editor.locator("strong")).toHaveText(story);
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  const preview = page.getByRole("dialog");
  await expect(preview.locator("strong:visible")).toHaveText(story);
  await expect(preview.locator("#sobre img")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Fechar prévia", exact: true })
    .click();
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await completeReview(page);
  // An alignment-only edit must enable Save and survive another publication.
  await editor.locator("p").filter({ hasText: story }).click();
  await page
    .getByRole("button", { name: "Alinhamento do texto", exact: true })
    .click();
  await page
    .getByRole("menuitemradio", { name: "Centralizar", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Salvar", exact: true }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.locator(".admin-notice")).toHaveText("Textos salvos.");
  await page.reload();
  await tabs.getByRole("button", { name: "Sobre", exact: true }).click();
  await expect(editor.locator("p").filter({ hasText: story })).toHaveCSS(
    "text-align",
    "center",
  );
  await page.goto("/");
  await expect(page.locator("#intro-title")).toContainText(name);
  await expect(page.locator("#sobre strong:visible")).toHaveText(story);
  await expect(
    page.locator("#sobre p:visible").filter({ hasText: story }),
  ).toHaveCSS("text-align", "center");
  await expect(page.locator("#sobre img")).toHaveCount(0);
});

test("current site sections preview and publish through the admin", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/admin");
  await page.getByLabel("E-mail", { exact: true }).fill("editor@example.com");
  await page.getByLabel("Senha", { exact: true }).fill("browser-test-password");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  const tabs = page.getByRole("navigation", { name: "Seções do portfólio" });
  const save = page.getByRole("button", { name: "Salvar", exact: true });
  const preview = page.getByRole("button", { name: "Preview", exact: true });
  const closePreview = page.getByRole("button", { name: "Fechar prévia" });

  await page.getByRole("button", { name: "Editar apresentação" }).click();
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Título da seção" })
    .fill("Selected projects");
  await preview.click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("heading", { name: "Selected projects" }),
  ).toBeVisible();
  await expect(
    page.getByRole("dialog").locator(".work-card").first(),
  ).toBeVisible();
  await closePreview.click();
  await save.click();
  await expect(page.locator(".admin-notice")).toHaveText("Textos salvos.");

  await tabs.getByRole("button", { name: "Experiência", exact: true }).click();
  await page.getByRole("button", { name: "Editar apresentação" }).click();
  const experienceIntro = "What I learned while volunteering.";
  await page
    .getByRole("textbox", { name: "Texto de apresentação" })
    .fill(experienceIntro);
  await preview.click();
  await expect(
    page.getByRole("dialog").getByRole("heading", { name: experienceIntro }),
  ).toBeVisible();
  await closePreview.click();
  await save.click();
  await expect(page.locator(".admin-notice")).toHaveText("Textos salvos.");

  await tabs.getByRole("button", { name: "Competências", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Front-end", exact: true })
    .fill("TypeScript");
  await page
    .getByRole("textbox", { name: "Front-end", exact: true })
    .press("Enter");
  await save.click();
  await expect(page.locator(".admin-notice")).toHaveText("Textos salvos.");

  await tabs
    .getByRole("button", { name: "Formação e idiomas", exact: true })
    .click();
  await page.getByLabel("Fim do curso técnico").fill("2027-03");
  await save.click();
  await expect(page.locator(".admin-notice")).toHaveText("Textos salvos.");

  await tabs.getByRole("button", { name: "Contato", exact: true }).click();
  await page
    .getByLabel("E-mail", { exact: true })
    .fill("portfolio@example.com");
  await page
    .getByLabel("Link do currículo em inglês")
    .fill("https://example.com/resume.pdf");
  await preview.click();
  await expect(
    page.getByRole("dialog").getByRole("link", { name: "Email", exact: true }),
  ).toHaveAttribute("href", "mailto:portfolio@example.com");
  await closePreview.click();
  await save.click();
  await expect(page.locator(".admin-notice")).toHaveText("Textos salvos.");

  await page.goto("/en");
  await expect(page.locator("#experiencias h2")).toHaveAccessibleName(
    experienceIntro,
  );
  await expect(page.locator("#projetos h2")).toHaveAccessibleName(
    "Selected projects",
  );
  await expect(page.locator("#competencias")).toContainText("TypeScript");
  await expect(
    page.locator('#educacao time[datetime="2027-03"]'),
  ).toBeVisible();
  await expect(
    page.locator('#inicio a[href="https://example.com/resume.pdf"]'),
  ).toBeVisible();
  await expect(
    page.locator('#contato a[href="mailto:portfolio@example.com"]'),
  ).toBeVisible();
  await page.goto("/");
  await expect(page.locator("#projetos h2")).toHaveAccessibleName(
    "Projetos de tecnologia",
  );
  await expect(page.locator("#competencias")).toContainText("TypeScript");
});
