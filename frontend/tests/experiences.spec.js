import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import defaults from "../src/i18n/default-site.json";
import { clickAdminNavigation } from "./admin-navigation";
import { completeReview } from "./review-helper";

test("uploaded experience photos form a carousel for that activity", async ({
  page,
  request,
}, info) => {
  const title = `Galeria extracurricular ${info.project.name}`;
  const primary = "Foto principal do teste";
  const secondary = "Segunda foto do teste";
  const third = "Terceira foto do teste";
  const primaryFile = "../backend/seed/images/nossa_casinha.jpeg";
  const additionalFiles = [
    "../backend/seed/images/mat_mov.jpeg",
    "../backend/seed/images/juventudes.jpeg",
  ];

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/admin");
  await page.getByLabel("E-mail", { exact: true }).fill("editor@example.com");
  await page.getByLabel("Senha", { exact: true }).fill("browser-test-password");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await clickAdminNavigation(
    page,
    page.getByRole("button", { name: "Experiência", exact: true }),
  );
  await page.getByRole("button", { name: "Nova experiência" }).click();
  await page.getByRole("textbox", { name: "Título", exact: true }).fill(title);
  await page
    .getByRole("combobox", { name: "Visibilidade" })
    .selectOption("publico");
  await page
    .getByLabel("Foto principal", { exact: true })
    .setInputFiles(primaryFile);
  const primaryPhoto = page.getByRole("img", { name: "Foto principal" });
  await expect(primaryPhoto).toBeVisible();
  await page.getByLabel("Texto alternativo", { exact: true }).fill(primary);
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await completeReview(page);
  const originalImage = await primaryPhoto.getAttribute("src");
  expect(originalImage).toMatch(/^\/api\/media\//);
  const addPhoto = page.getByLabel("Adicionar imagens à galeria", {
    exact: true,
  });
  await expect(addPhoto).toBeVisible();
  await addPhoto.setInputFiles(additionalFiles);
  await expect(
    page.getByRole("img", { name: "Imagem adicional 2", exact: true }),
  ).toBeVisible();
  await expect(primaryPhoto).toHaveAttribute("src", originalImage);
  await page
    .getByLabel("Texto alternativo da imagem adicional 1", { exact: true })
    .fill(secondary);
  await page
    .getByLabel("Texto alternativo da imagem adicional 2", { exact: true })
    .fill(third);

  const preview = page.getByRole("dialog", { name: "Preview do item" });
  const previewButton = page.getByRole("button", {
    name: "Preview",
    exact: true,
  });
  const closePreview = page.getByRole("button", { name: "Fechar prévia" });
  const uniform = page.getByRole("checkbox", { name: /Padronizar tamanho/ });
  await expect(uniform).not.toBeChecked();
  await previewButton.click();
  const previewCarousel = preview.getByRole("region", {
    name: `Imagens de ${title}`,
  });
  const previewFirst = previewCarousel.getByRole("img", { name: primary });
  await expect(previewFirst).toHaveCSS("object-fit", "contain");
  const viewport = previewCarousel.locator('[data-slot="carousel-content"]');
  await expect
    .poll(() => previewFirst.evaluate((image) => image.naturalWidth))
    .toBeGreaterThan(0);
  const referenceRatio = await previewFirst.evaluate(
    (image) => `${image.naturalWidth} / ${image.naturalHeight}`,
  );
  const firstHeight = await viewport.evaluate(
    (element) => element.clientHeight,
  );
  await previewCarousel.press("ArrowRight");
  await expect
    .poll(() => viewport.evaluate((element) => element.clientHeight))
    .toBeGreaterThan(firstHeight);
  await closePreview.click();
  await uniform.check();
  await previewButton.click();
  const previewImages = previewCarousel.getByRole("img");
  await expect(previewImages).toHaveCount(3);
  for (const [index, image] of (await previewImages.all()).entries()) {
    await expect(image).toHaveCSS(
      "object-fit",
      index === 0 ? "contain" : "cover",
    );
    await expect(image.locator("..")).toHaveCSS("aspect-ratio", referenceRatio);
  }
  await closePreview.click();
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await completeReview(page);

  const entries = await (await page.request.get("/api/experiencias")).json();
  const activity = entries.find(({ titulo }) => titulo === title);
  expect(activity).toBeDefined();
  try {
    expect(activity.imagemUrl).toBe(originalImage);
    expect(activity.imagensUniformes).toBe(true);
    expect(activity.imagensAdicionais).toHaveLength(2);
    const [secondImage, thirdImage] = activity.imagensAdicionais.map(
      ({ assetId }) => `/api/media/${assetId}`,
    );
    for (const [url, file] of [
      [activity.imagemUrl, primaryFile],
      [secondImage, additionalFiles[0]],
      [thirdImage, additionalFiles[1]],
    ]) {
      const response = await request.get(url);
      await expect(response).toBeOK();
      expect((await response.body()).equals(await readFile(file))).toBe(true);
    }
    for (const [path, region, previous, next] of [
      ["/", "Imagens de", "Imagem anterior", "Próxima imagem"],
      ["/en", "Images of", "Previous image", "Next image"],
    ]) {
      const carousel = page
        .locator(`#experiencia-${activity.id}`)
        .getByRole("region", { name: `${region} ${title}` });
      const first = carousel.getByRole("img", { name: primary });
      const second = carousel.getByRole("img", { name: secondary });
      const last = carousel.getByRole("img", { name: third });
      const previousButton = carousel.getByRole("button", { name: previous });
      const nextButton = carousel.getByRole("button", { name: next });
      const scripts = "**/_next/static/chunks/*.js";
      const { promise: imageReady, resolve: releaseScripts } =
        Promise.withResolvers();
      await page.route(scripts, async (route) => {
        await imageReady;
        await route.continue();
      });
      try {
        await page.goto(`${path}#experiencias`, { waitUntil: "commit" });
        await carousel.scrollIntoViewIfNeeded();
        await expect
          .poll(() => first.evaluate((image) => image.naturalWidth))
          .toBeGreaterThan(0);
      } finally {
        releaseScripts();
        await page.unrouteAll({ behavior: "wait" });
      }
      await expect(carousel.getByRole("button")).toHaveCount(2);
      await expect(first).toHaveAttribute("src", activity.imagemUrl);
      await expect(second).toHaveAttribute("src", secondImage);
      await expect(last).toHaveAttribute("src", thirdImage);
      await expect(async () => {
        await carousel.scrollIntoViewIfNeeded();
        await expect(first).toBeInViewport({ ratio: 0.5, timeout: 1000 });
      }).toPass({ timeout: 6500 });
      await expect(first.locator("..")).toHaveCSS(
        "aspect-ratio",
        referenceRatio,
      );
      await expect(second.locator("..")).toHaveCSS(
        "aspect-ratio",
        referenceRatio,
      );
      await nextButton.click();
      await expect(second).toBeInViewport({ ratio: 0.5 });
      await expect
        .poll(() => second.evaluate((image) => image.naturalWidth))
        .toBeGreaterThan(0);
      await carousel.press("ArrowRight");
      await expect(last).toBeInViewport({ ratio: 0.5 });
      await nextButton.click();
      await expect(first).toBeInViewport({ ratio: 0.5 });
      await previousButton.click();
      await expect(last).toBeInViewport({ ratio: 0.5 });
      await expect(
        page
          .locator("#experiencia-exp-03")
          .locator(`img[src="${secondImage}"]`),
      ).toHaveCount(0);
    }
  } finally {
    const response = await page.request.get(
      `/api/admin/experiencias/${activity.id}`,
    );
    const { revision } = await response.json();
    const { csrf } = await (await page.request.get("/api/auth/session")).json();
    const removed = await page.request.delete(
      `/api/admin/experiencias/${activity.id}`,
      {
        headers: { origin: "http://localhost:3100", "x-csrf-token": csrf },
        data: { revision },
      },
    );
    expect(removed.ok()).toBe(true);
  }
});

test("the timeline summarizes all extracurricular projects in both languages", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [path, heading, highlights] of [
    [
      "/",
      defaults["pt-BR"].experienceIntro,
      [
        "melhorar a convivência",
        "conversei em inglês",
        "16 a 25 alunos",
        "3 edições",
        "12 artigos",
      ],
    ],
    [
      "/en",
      defaults["en-US"].experienceIntro,
      [
        "help students get along",
        "spoke English",
        "16 to 25 students",
        "3 issues",
        "12 articles",
      ],
    ],
  ]) {
    await page.goto(`${path}#experiencias`);
    const section = page.locator("#experiencias");
    const sharedBackground = page.locator(".projects-experiences");
    await expect(sharedBackground).toHaveCSS(
      "background-color",
      "rgb(0, 0, 0)",
    );
    await expect(
      sharedBackground.locator(":scope > .room-background"),
    ).toHaveCount(1);
    await expect(
      sharedBackground.locator("#projetos + #experiencias"),
    ).toHaveCount(1);
    await expect(section).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    const title = section.getByRole("heading", { level: 2 });
    await expect(title).toHaveAccessibleName(heading);
    await expect(title).toHaveCSS("text-align", "center");
    await expect(section.getByRole("heading", { level: 3 })).toHaveCount(5);
    for (const title of await section.getByRole("heading").all()) {
      await expect(title).toHaveCSS("background-image", "none");
      await expect(title).not.toHaveCSS("color", "rgba(0, 0, 0, 0)");
    }
    await expect(section.locator(".experience-timeline path")).toHaveCount(10);
    for (const [index, id] of [
      "exp-01",
      "exp-02",
      "exp-03",
      "exp-05",
      "exp-04",
    ].entries()) {
      const project = section.locator(`#experiencia-${id}`);
      await expect(project.locator(".experience-date")).toHaveText(
        /\d{2}\/\d{4}/,
      );
      await expect(
        project.locator(".experience-context p, .experience-body p"),
      ).toHaveCount(id === "exp-03" ? 3 : 2);
      if (id === "exp-01") {
        await expect(project.locator(".experience-context li")).toHaveCount(2);
      }
      await expect(
        project
          .getByText(highlights[index], { exact: true })
          .and(project.locator("strong")),
      ).toBeVisible();
    }
  }
});

async function openExperienceTimeline(page) {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const intro = page.locator(".experience-intro");
  await expect(intro.locator("[data-typewriting]")).toHaveAttribute(
    "data-typewriting",
    "pending",
  );
  await intro.locator("..").evaluate((scene) => {
    scene.scrollIntoView({ block: "center", behavior: "instant" });
  });
  await expect(page.locator(".experience-stories")).not.toHaveAttribute(
    "data-experience-intro-pending",
    { timeout: 20000 },
  );
}

test("the timeline reveals each project when the line reaches its date", async ({
  page,
  isMobile,
}) => {
  await openExperienceTimeline(page);
  const timeline = page.locator(".experience-timeline");
  const axes = timeline.locator(".experience-timeline-axis");
  const stories = page.locator(".experience-story");
  await expect(axes).toHaveCount(5);

  for (const index of [0, 2]) {
    await axes.nth(index).evaluate((path) => {
      const bounds = path.getBoundingClientRect();
      window.scrollBy({
        top: bounds.top + bounds.height / 2 - window.innerHeight,
        behavior: "instant",
      });
    });
    await expect
      .poll(() =>
        timeline.evaluate((svg) => {
          const { top, height } = svg.getBoundingClientRect();
          const clip = getComputedStyle(svg).clipPath;
          const hidden = Number(clip.match(/([\d.]+)%/)?.[1]);
          return Math.abs(
            top + height * (1 - hidden / 100) - window.innerHeight,
          );
        }),
      )
      .toBeLessThan(3);
    await expect(axes.nth(index)).toHaveCSS("clip-path", "none");
    await expect(stories.nth(index)).toHaveAttribute(
      "data-experience-sequence",
      "playing",
    );
    await expect(timeline).toBeVisible();

    const nextStory = stories.nth(index + 1);
    await expect(nextStory).toHaveAttribute(
      "data-experience-sequence",
      "pending",
    );
    const heading = nextStory.locator(".experience-story-heading");
    const firstLetter = heading.getByRole("heading").locator("span").first();
    await expect(firstLetter).toHaveCSS("opacity", "0");
    await nextStory.locator(".experience-date").evaluate((date) => {
      const { top, height } = date.getBoundingClientRect();
      window.scrollBy({
        top: top + height / 2 - window.innerHeight + 12,
        behavior: "instant",
      });
    });
    await expect(nextStory).toHaveAttribute(
      "data-experience-sequence",
      "playing",
    );
    await expect(
      timeline.locator(".experience-timeline-branch").nth(index + 1),
    ).toHaveAttribute("data-drawn", "true");
    const { lineEnd, dotStart, dotEnd, dateStart, dateEnd, headingStart } =
      await nextStory.evaluate(
        (story, { index, isMobile }) => {
          const date = story.querySelector(".experience-date");
          const branch = story.parentElement.querySelectorAll(
            ".experience-timeline-branch",
          )[index];
          function timing(element, pseudo) {
            const { animationDelay, animationDuration } = getComputedStyle(
              element,
              pseudo,
            );
            const start = Number.parseFloat(animationDelay);
            return { start, end: start + Number.parseFloat(animationDuration) };
          }
          const line = isMobile ? null : timing(branch.querySelector("path"));
          const dot = isMobile
            ? timing(date, "::before")
            : timing(branch.querySelector("circle"));
          const dateText = timing(
            isMobile ? date.querySelector(".experience-date-label") : date,
          );
          const heading = timing(story.querySelector("h3 span"));
          return {
            lineEnd: line?.end ?? 0,
            dotStart: dot.start,
            dotEnd: dot.end,
            dateStart: dateText.start,
            dateEnd: dateText.end,
            headingStart: heading.start,
          };
        },
        { index: index + 1, isMobile },
      );
    expect(dotStart).toBeCloseTo(lineEnd);
    expect(dateStart).toBeCloseTo(dotEnd);
    expect(headingStart).toBeGreaterThanOrEqual(dateEnd - 0.001);
    await expect(firstLetter).toHaveCSS("opacity", "1");
  }
});

test("experience buttons appear in order after the story finishes typing", async ({
  page,
}) => {
  await openExperienceTimeline(page);

  const story = page.locator("#experiencia-exp-02");
  const date = story.locator(".experience-date");
  const links = story.locator(".experience-links");
  const lastLetter = story
    .locator("[data-experience-typewriting] span[style*='--char-index']")
    .last();
  await date.evaluate((element) => {
    window.scrollBy({
      top: element.getBoundingClientRect().top - window.innerHeight - 48,
      behavior: "instant",
    });
  });
  await expect(story).toHaveAttribute("data-experience-sequence", "pending");
  await expect(lastLetter).toHaveCSS("opacity", "0");
  await expect(links.getByRole("link")).toHaveCount(0);
  await date.evaluate((element) => {
    element.scrollIntoView({ block: "center", behavior: "instant" });
  });

  await expect(story).toHaveAttribute("data-experience-sequence", "playing");
  const [siteReveal, instagramReveal] = await links
    .locator("a")
    .evaluateAll((anchors) =>
      anchors.map(
        (anchor) => anchor.getAnimations()[0].effect.getTiming().delay,
      ),
    );
  const typingEnd = await lastLetter.evaluate(
    (letter) => letter.getAnimations()[0].effect.getComputedTiming().endTime,
  );
  expect(siteReveal).toBeGreaterThanOrEqual(typingEnd);
  expect(instagramReveal).toBeGreaterThan(siteReveal);
  await expect(lastLetter).toHaveCSS("opacity", "1", { timeout: 10000 });
  await expect(links.getByRole("link")).toHaveCount(2);

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(story).toHaveAttribute("data-experience-sequence", "pending");
  await expect(links.getByRole("link")).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(links.getByRole("link")).toHaveCount(2);
});

test("a pending photo does not hold back the timeline heading", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  let releaseImages;
  const imageGate = new Promise((resolve) => {
    releaseImages = resolve;
  });
  await page.route("**/api/media/**", async (route) => {
    if (route.request().resourceType() === "image") await imageGate;
    await route.continue();
  });

  try {
    await page.goto("/#experiencias", { waitUntil: "domcontentloaded" });
    const story = page.locator(".experience-story").first();
    const writing = page.locator(".experience-intro [data-typewriting]");
    await writing.locator("../..").evaluate((scene) => {
      scene.scrollIntoView({ block: "center", behavior: "instant" });
    });
    await expect(writing).toHaveAttribute("data-typewriting-complete", "", {
      timeout: 10000,
    });
    await expect(page.locator(".experience-stories")).not.toHaveAttribute(
      "data-experience-intro-pending",
    );
    const heading = story.locator(".experience-story-heading");
    await heading.scrollIntoViewIfNeeded();
    await expect(heading.getByRole("heading").locator("span").last()).toHaveCSS(
      "opacity",
      "1",
    );
    await expect(story).toHaveAttribute("data-experience-sequence", "playing");
    const image = story.locator(".experience-figure img").first();
    expect(await image.evaluate((element) => element.complete)).toBe(false);
  } finally {
    releaseImages();
    await page.unrouteAll({ behavior: "wait" });
  }
});

test("the portrait and transition typing replay together", async ({ page }) => {
  await page.goto("/");
  const intro = page.locator(".experience-intro");
  const writing = intro.locator("[data-typewriting]");
  const scene = intro.locator("..");
  const portrait = scene.locator("canvas");
  const firstLetter = intro.locator("[style*='--char-index']").first();
  const lastLetter = intro.locator("[style*='--char-index']").last();

  await expect(writing).toHaveAttribute("data-typewriting", "pending");
  await scene.scrollIntoViewIfNeeded();
  await expect(writing).toHaveAttribute("data-typewriting", "playing");
  await expect(firstLetter).toHaveCSS("opacity", "1");
  await expect(lastLetter).toHaveCSS("opacity", "0");
  const portraitPixels = () =>
    portrait.evaluate((canvas) => canvas.toDataURL());
  await expect(lastLetter).toHaveCSS("opacity", "1", { timeout: 10000 });
  await intro.evaluate(async (element) => {
    const animations = element.getAnimations({ subtree: true });
    await Promise.all(animations.map((animation) => animation.finished));
  });
  const restingFrame = await portraitPixels();
  await expect(lastLetter).toHaveCSS("opacity", "1");
  expect(await portraitPixels()).toBe(restingFrame);
  await page.evaluate(async () => {
    window.scrollTo({ top: 0, behavior: "instant" });
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  });
  await expect(writing).toHaveAttribute("data-typewriting", "pending");
  const blankFrame = await portraitPixels();
  await Promise.all([
    page.waitForFunction(
      ({ blankFrame, restingFrame }) => {
        const intro = document.querySelector(".experience-intro");
        const writing = intro.querySelector("[data-typewriting]");
        if (writing.dataset.typewriting !== "playing") return false;
        const frame = intro.parentElement.querySelector("canvas").toDataURL();
        return frame !== blankFrame && frame !== restingFrame;
      },
      { blankFrame, restingFrame },
    ),
    scene.evaluate((element) => {
      element.scrollIntoView({ block: "center", behavior: "instant" });
    }),
  ]);
  await expect(lastLetter).toHaveCSS("opacity", "0");
  await expect(lastLetter).toHaveCSS("opacity", "1", { timeout: 10000 });

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await scene.scrollIntoViewIfNeeded();
  await expect(lastLetter).toHaveCSS("opacity", "1");
  await expect.poll(portraitPixels).not.toBe(blankFrame);
  const stillFrame = await portraitPixels();
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 150)));
  expect(await portraitPixels()).toBe(stillFrame);
});

test("the portrait moves without warping on hover and ripples when activated", async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator("[data-portfolio-opening]")).toBeHidden();
  const intro = page.locator(".experience-intro");
  const scene = intro.locator("..");
  const portrait = scene.locator("canvas");
  const control = scene.getByRole("button", {
    name: "Animar retrato em partículas",
  });
  await scene.evaluate((element) => {
    element.scrollIntoView({ block: "center", behavior: "instant" });
  });
  await expect(scene).toBeInViewport({ ratio: 0.25 });
  await expect(control).toBeEnabled({ timeout: 15000 });
  await expect(intro.locator("[data-typewriting]")).toHaveAttribute(
    "data-typewriting",
    "playing",
  );
  await intro.evaluate(async (element) => {
    const animations = element.getAnimations({ subtree: true });
    await Promise.all(animations.map((animation) => animation.finished));
  });
  const bounds = await control.boundingBox();
  const position = { x: bounds.width * 0.55, y: bounds.height * 0.4 };
  const pixels = () => portrait.evaluate((canvas) => canvas.toDataURL());
  const restingFrame = await pixels();

  if (testInfo.project.name === "desktop") {
    const restingTransform = await portrait.evaluate(
      (canvas) => getComputedStyle(canvas).transform,
    );
    await control.hover({ position });
    await expect(portrait).not.toHaveCSS("transform", restingTransform);
    const { a, b, c, d, is2D } = await portrait.evaluate((canvas) =>
      new DOMMatrixReadOnly(getComputedStyle(canvas).transform).toJSON(),
    );
    expect([a, b, c, d, is2D]).toEqual([1, 0, 0, 1, true]);
    expect(await pixels()).toBe(restingFrame);
    await page.mouse.move(0, 0);
    await expect(portrait).toHaveCSS("transform", restingTransform);
  }

  await Promise.all([
    page.waitForFunction(
      (frame) =>
        document
          .querySelector(".experience-intro")
          .parentElement.querySelector("canvas")
          .toDataURL() !== frame,
      restingFrame,
    ),
    testInfo.project.name === "mobile"
      ? control.tap({ position })
      : control.press("Enter"),
  ]);
  await expect.poll(pixels).toBe(restingFrame);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(scene.locator("button")).toBeDisabled();
});

test("editor bold persists as an inline pink highlight in previews and the public page", async ({
  page,
}, info) => {
  const text = `6 meses de cuidado (${info.project.name})`;
  const title = `Bold preview ${info.project.name}`;
  await page.goto("/admin");
  await page.getByLabel("E-mail", { exact: true }).fill("editor@example.com");
  await page.getByLabel("Senha", { exact: true }).fill("browser-test-password");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await clickAdminNavigation(
    page,
    page.getByRole("button", { name: "Experiência", exact: true }),
  );
  await page
    .getByRole("button", { name: "Nova experiência", exact: true })
    .click();
  await page.getByRole("textbox", { name: "Título", exact: true }).fill(title);
  await page
    .getByRole("textbox", { name: "Categoria", exact: true })
    .fill("Voluntariado");
  await page
    .getByRole("combobox", { name: "Visibilidade" })
    .selectOption("publico");
  const editor = page.getByRole("textbox", { name: "Descrição", exact: true });
  await editor.click();
  await editor.press("ControlOrMeta+a");
  await editor.press("Backspace");
  await editor.pressSequentially(text);
  await expect(editor).toHaveText(text);
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await completeReview(page);
  await editor.click();
  await editor.press("ControlOrMeta+a");
  const bold = page.getByRole("button", { name: "Negrito", exact: true });
  if ((await bold.getAttribute("aria-pressed")) === "true") await bold.click();
  await bold.click();
  await expect(editor.locator("strong")).toHaveText(text);
  await expect(editor.locator("strong")).toHaveCSS(
    "color",
    "rgb(255, 195, 224)",
  );
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  const review = page.getByRole("dialog", {
    name: "Revisar traduções",
    exact: true,
  });
  await expect(review.locator("strong")).toHaveText([text, text]);
  await completeReview(page);
  await expect(page.locator(".admin-notice")).toBeVisible();
  await page.reload();
  await clickAdminNavigation(
    page,
    page.getByRole("button", { name: "Experiência", exact: true }),
  );
  await page
    .locator(".admin-list .item-title")
    .getByText(title, { exact: true })
    .click();
  await expect(editor.locator("strong")).toHaveText(text);
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  const preview = page.getByRole("dialog", {
    name: "Preview do item",
    exact: true,
  });
  await expect(preview.locator("strong")).toHaveText(text);
  await expect(preview.locator("strong")).toHaveCSS(
    "color",
    "rgb(255, 195, 224)",
  );
  await expect(preview.locator(".experience-result")).toHaveCount(0);
  await page.goto("/");
  const rows = await (await page.request.get("/api/experiencias")).json();
  const id = rows.find((item) => item.titulo === title).id;
  await expect(page.locator(`#experiencia-${id} strong`)).toHaveText(text);
  const current = await (
    await page.request.get(`/api/admin/experiencias/${id}`)
  ).json();
  const session = await (await page.request.get("/api/auth/session")).json();
  const removed = await page.request.delete(`/api/admin/experiencias/${id}`, {
    headers: { origin: "http://localhost:3100", "x-csrf-token": session.csrf },
    data: { revision: current.revision },
  });
  expect(removed.ok()).toBe(true);
});
