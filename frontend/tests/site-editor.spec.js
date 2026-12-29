import { expect, test } from "@playwright/test";
import { scrollToAboutStep } from "./about-scroll";
import { clickAdminNavigation, openAdminNavigation } from "./admin-navigation";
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

test("replaces the résumé PDFs from Início and shares them with Contato", async ({
  page,
  request,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/admin");
  await page.getByLabel("E-mail", { exact: true }).fill("editor@example.com");
  await page.getByLabel("Senha", { exact: true }).fill("browser-test-password");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  const tabs = page.getByRole("navigation", { name: "Seções do portfólio" });
  await clickAdminNavigation(
    page,
    tabs.getByRole("button", { name: "Início", exact: true }),
  );
  await expect(page.locator("#introGreeting")).toHaveCount(0);
  const resumes = page.getByRole("group", { name: "Currículos em PDF" });
  await expect(resumes.locator(".field-grid")).toHaveCSS("margin-top", "16px");
  for (const id of ["resumePtId", "resumeEnId"]) {
    await expect(resumes.locator(`label[for="${id}"]`)).toHaveCSS(
      "font-weight",
      "700",
    );
  }
  const current = resumes.getByRole("link", { name: "Ver PDF atual ↗" });
  await expect(current).toHaveCount(2);
  const portuguese = resumes.getByLabel("PDF do currículo em português");
  const english = resumes.getByLabel("PDF do currículo em inglês");
  await expect(portuguese).toHaveAttribute("accept", "application/pdf");
  const uploaded = resumes.getByRole("link", { name: "Ver arquivo enviado ↗" });
  const save = page.getByRole("button", { name: "Salvar", exact: true });

  await portuguese.setInputFiles("public/fernanda-gabriela-curriculo.pdf");
  await expect(uploaded).toHaveAttribute("href", /^\/api\/media\//);
  const originalUpload = await uploaded.getAttribute("href");
  await save.click();
  await expect(page.locator(".admin-notice")).toHaveText("Textos salvos.");

  await clickAdminNavigation(
    page,
    tabs.getByRole("button", { name: "Contato", exact: true }),
  );
  await expect(uploaded).toHaveAttribute("href", originalUpload);
  await portuguese.setInputFiles("public/fernanda-gabriela-resume.pdf");
  await expect(uploaded).not.toHaveAttribute("href", originalUpload);
  const replacement = await uploaded.getAttribute("href");
  await english.setInputFiles("public/fernanda-gabriela-curriculo.pdf");
  await expect(uploaded).toHaveCount(2);
  const englishUpload = await uploaded.nth(1).getAttribute("href");
  await save.click();
  await expect(page.locator(".admin-notice")).toHaveText("Textos salvos.");

  for (const [path, href] of [
    ["/", replacement],
    ["/en", englishUpload],
  ]) {
    await page.goto(path);
    await expect(page.locator("#inicio a[download]")).toHaveAttribute(
      "href",
      href,
    );
    await expect(page.locator("#contato a[download]")).toHaveAttribute(
      "href",
      href,
    );
    const response = await request.get(href);
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toContain("application/pdf");
  }
});

test("publishes images for the intro, About cards and education, and a downloadable résumé", async ({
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

  await clickAdminNavigation(
    page,
    tabs.getByRole("button", { name: "Início", exact: true }),
  );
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

  await clickAdminNavigation(
    page,
    tabs.getByRole("button", { name: "Sobre mim", exact: true }),
  );
  const thirdCard = page.getByRole("article", { name: "Card 3", exact: true });
  await expect(
    thirdCard.getByRole("textbox", { name: "Frase do card 3" }),
  ).toContainText("É desse processo");
  const thirdImage = thirdCard.getByLabel("Imagem do card 3", { exact: true });
  const originalViewport = page.viewportSize();
  for (const width of [568, 851, 1440]) {
    await page.setViewportSize({ width, height: 768 });
    const uploadLayout = await thirdCard.evaluate((card) => {
      const [text, image] = card.querySelector(".field-grid").children;
      return {
        stacked: image.offsetTop > text.offsetTop,
        uploadWidth: image.querySelector('input[type="file"]').clientWidth,
      };
    });
    expect(uploadLayout.stacked).toBe(width !== 1440);
    expect(uploadLayout.uploadWidth).toBeGreaterThanOrEqual(140);
  }
  await page.setViewportSize(originalViewport);
  await thirdImage.setInputFiles("public/foto_perfil.jpeg");
  const thirdPreview = thirdCard.locator(".file-preview img");
  await expect(thirdPreview).toHaveAttribute("src", /^\/api\/media\//);
  const cardImage = await thirdPreview.getAttribute("src");
  expect((await request.get(cardImage)).status()).toBe(404);
  await save.click();
  await expect(page.locator(".admin-notice")).toHaveText("Textos salvos.");
  await page.getByRole("button", { name: "English", exact: true }).click();
  await expect(thirdPreview).toHaveAttribute("src", cardImage);
  await expect(
    thirdCard.getByRole("textbox", { name: "Frase do card 3" }),
  ).toContainText("This process");

  await clickAdminNavigation(
    page,
    tabs.getByRole("button", { name: "Formação e idiomas" }),
  );
  await page
    .getByLabel("Foto da formação")
    .setInputFiles("public/foto_perfil.jpeg");
  await expect(page.locator(".file-preview img")).toHaveAttribute(
    "src",
    /^\/api\/media\//,
  );
  await save.click();
  await expect(page.locator(".admin-notice")).toHaveText("Textos salvos.");

  await clickAdminNavigation(
    page,
    tabs.getByRole("button", { name: "Contato", exact: true }),
  );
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
  const about = page.locator("#sobre");
  await scrollToAboutStep(about, 0);
  await expect(about.locator('article[aria-hidden="false"]')).toBeInViewport();
  const loaded = page.waitForResponse((response) =>
    response.url().endsWith(cardImage),
  );
  await scrollToAboutStep(about, 2);
  expect((await loaded).ok()).toBe(true);
  await expect(
    about
      .getByRole("button", { name: "Animar as partículas da imagem" })
      .locator("canvas"),
  ).toHaveAttribute("data-formation-started", "");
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
  await openAdminNavigation(page);
  const tabs = page.locator(".admin-tabs");
  await expect(tabs.getByRole("button")).toHaveText([
    "Início",
    "Sobre mim",
    "Projetos",
    "Experiência",
    "Prêmios",
    "Competências",
    "Formação e idiomas",
    "Contato",
  ]);
  await clickAdminNavigation(
    page,
    tabs.getByRole("button", { name: "Início", exact: true }),
  );
  await page.getByRole("textbox", { name: "Nome", exact: true }).fill(name);
  await clickAdminNavigation(
    page,
    tabs.getByRole("button", { name: "Sobre mim", exact: true }),
  );
  await expect(
    page.getByRole("alertdialog", { name: "Descartar as alterações?" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: "Nome", exact: true }),
  ).toHaveValue(name);
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.locator(".admin-notice")).toHaveText("Textos salvos.");
  await clickAdminNavigation(
    page,
    tabs.getByRole("button", { name: "Sobre mim", exact: true }),
  );
  await page
    .getByRole("button", { name: "Adicionar card", exact: true })
    .click();
  const newCard = page.getByRole("article", { name: "Card 4", exact: true });
  await expect(
    newCard.getByRole("textbox", { name: "Frase do card 4" }),
  ).toBeVisible();
  await expect(newCard.getByLabel("Imagem do card 4")).toBeVisible();
  await newCard.getByRole("button", { name: "Remover card 4" }).click();
  await expect(newCard).toHaveCount(0);
  const firstCard = page.getByRole("article", { name: "Card 1", exact: true });
  const editor = firstCard.getByRole("textbox", {
    name: "Frase do card 1",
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
  const bold = firstCard.getByRole("button", { name: "Negrito", exact: true });
  if ((await bold.getAttribute("aria-pressed")) !== "true") await bold.click();
  await firstCard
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
  const previewAbout = preview.locator("#sobre");
  const lastCard = previewAbout.locator("article").last();
  await scrollToAboutStep(previewAbout, 2);
  await expect(lastCard).toHaveAttribute("aria-hidden", "false");
  await expect(preview.locator("[data-projects-intro]")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Fechar prévia", exact: true })
    .click();
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  const review = page.getByRole("dialog", { name: "Revisar traduções" });
  const originalViewport = page.viewportSize();
  await expect(review).toBeVisible();
  for (const width of [320, 768]) {
    await page.setViewportSize({ width, height: 568 });
    await expect
      .poll(() =>
        review.evaluate((dialog) => {
          const bounds = dialog.getBoundingClientRect();
          return (
            bounds.left >= 15 &&
            innerWidth - bounds.right >= 15 &&
            dialog.scrollWidth === dialog.clientWidth
          );
        }),
      )
      .toBe(true);
  }
  await page.setViewportSize(originalViewport);
  await completeReview(page);
  // An alignment-only edit must enable Save and survive another publication.
  await editor.locator("p").filter({ hasText: story }).click();
  await firstCard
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
  await clickAdminNavigation(
    page,
    tabs.getByRole("button", { name: "Sobre mim", exact: true }),
  );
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

  await clickAdminNavigation(
    page,
    tabs.getByRole("button", { name: "Projetos", exact: true }),
  );
  await page.getByRole("button", { name: "Editar apresentação" }).click();
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Título acessível da seção" })
    .fill("Selected projects");
  await page
    .getByRole("textbox", { name: "Texto de apresentação" })
    .fill("I build tools for real people.\nExplore some projects:");
  await preview.click();
  await expect(
    page.getByRole("dialog").getByRole("region", { name: "Selected projects" }),
  ).toBeVisible();
  await expect(
    page.getByRole("dialog").locator(".work-card").first(),
  ).toBeVisible();
  await expect(
    page.getByRole("dialog").locator("[data-projects-invitation]"),
  ).toHaveCount(1);
  await closePreview.click();
  await save.click();
  await expect(page.locator(".admin-notice")).toHaveText("Textos salvos.");

  await clickAdminNavigation(
    page,
    tabs.getByRole("button", { name: "Experiência", exact: true }),
  );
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

  await clickAdminNavigation(
    page,
    tabs.getByRole("button", { name: "Prêmios", exact: true }),
  );
  await page.getByRole("button", { name: "Editar apresentação" }).click();
  const awardsIntro = "These recognitions mark milestones in my education.";
  await page
    .getByRole("textbox", { name: "Texto de apresentação" })
    .fill(awardsIntro);
  await preview.click();
  await expect(page.getByRole("dialog").locator("#premios")).toContainText(
    awardsIntro,
  );
  await closePreview.click();
  await save.click();
  await expect(page.locator(".admin-notice")).toHaveText("Textos salvos.");

  await clickAdminNavigation(
    page,
    tabs.getByRole("button", { name: "Competências", exact: true }),
  );
  await page.getByLabel("Título do grupo de front-end").fill("Web development");
  await page
    .getByRole("textbox", { name: "Front-end", exact: true })
    .fill("TypeScript");
  await page
    .getByRole("textbox", { name: "Front-end", exact: true })
    .press("Enter");
  await save.click();
  await expect(page.locator(".admin-notice")).toHaveText("Textos salvos.");

  await clickAdminNavigation(
    page,
    tabs.getByRole("button", { name: "Formação e idiomas", exact: true }),
  );
  await page.getByLabel("Fim do curso técnico").fill("2027-03");
  await page.getByLabel("Subtítulo de formação").fill("Studies");
  await page.getByLabel("Subtítulo de idiomas").fill("Languages I speak");
  await save.click();
  await expect(page.locator(".admin-notice")).toHaveText("Textos salvos.");

  await clickAdminNavigation(
    page,
    tabs.getByRole("button", { name: "Contato", exact: true }),
  );
  const email = "portfolio@example.com";
  const linkedin = "https://www.linkedin.com/in/portfolio-test";
  const whatsapp = "+1 (202) 555-0100";
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page.getByLabel("Link do LinkedIn").fill(linkedin);
  await page.getByLabel("WhatsApp com código do país").fill(whatsapp);
  await page
    .getByLabel("Link do currículo em inglês")
    .fill("https://example.com/resume.pdf");
  await preview.click();
  await expect(
    page.getByRole("dialog").getByRole("link", { name: email, exact: true }),
  ).toHaveAttribute("href", `mailto:${email}`);
  await closePreview.click();
  await save.click();
  await expect(page.locator(".admin-notice")).toHaveText("Textos salvos.");

  await page.goto("/en");
  await expect(page.locator("#experiencias h2")).toHaveAccessibleName(
    experienceIntro,
  );
  await expect(page.locator("#projetos")).toHaveAccessibleName(
    "Selected projects",
  );
  await expect(page.locator("#competencias")).toContainText("TypeScript");
  await expect(page.locator("#competencias")).toContainText("Web development");
  await expect(page.locator("#projetos")).toContainText(
    "I build tools for real people.",
  );
  await expect(page.locator("#premios")).toContainText(awardsIntro);
  await expect(page.locator("#educacao")).toContainText("Studies");
  await expect(page.locator("#educacao")).toContainText("Languages I speak");
  await expect(
    page.locator('#educacao time[datetime="2027-03"]'),
  ).toBeVisible();
  await expect(
    page.locator('#inicio a[href="https://example.com/resume.pdf"]'),
  ).toBeVisible();
  const contactEmail = page
    .locator("#contato")
    .getByRole("link", { name: email, exact: true });
  await expect(contactEmail).toBeVisible();
  await expect(contactEmail).toHaveAttribute("href", `mailto:${email}`);
  await expect(
    page.locator("#contato").getByRole("link", { name: "LinkedIn" }),
  ).toHaveAttribute("href", linkedin);
  await expect(
    page
      .locator("#contato")
      .getByRole("link", { name: "WhatsApp", exact: true }),
  ).toHaveAttribute("href", "https://wa.me/12025550100");
  await page.goto("/");
  await expect(page.locator("#projetos")).toHaveAccessibleName(
    "Projetos de tecnologia",
  );
  await expect(page.locator("#competencias")).not.toContainText("TypeScript");
  await expect(page.locator("#premios")).not.toContainText(awardsIntro);
  await expect(page.locator("#competencias")).toContainText("Front-end");
  await expect(page.locator("#educacao")).toContainText("Formação");
});
