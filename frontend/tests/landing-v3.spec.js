import { expect, test } from "@playwright/test";
import { scrollToAboutStep } from "./about-scroll";

test("the portfolio stays black in both languages with a previously saved light preference", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.addInitScript(() =>
    localStorage.setItem("portfolio-theme", "light"),
  );

  for (const path of ["/", "/en"]) {
    await page.goto(path);
    await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
    await expect(page.locator("body")).toHaveCSS(
      "background-color",
      "rgb(0, 0, 0)",
    );
    await expect(page.locator("#contato")).toHaveCSS(
      "background-color",
      "rgb(0, 0, 0)",
    );
    const english = path === "/en";
    const awards = page.getByRole("region", {
      name: english ? "Recognition" : "Reconhecimentos",
      exact: true,
    });
    await expect(awards).toHaveCSS("background-color", "rgb(0, 0, 0)");
    const response = await page.request.get(
      `/api/premios?locale=${english ? "en-US" : "pt-BR"}`,
    );
    expect(response.ok()).toBe(true);
    const published = await response.json();
    expect(published.length).toBeGreaterThan(0);
    await expect(awards.getByRole("heading", { level: 3 })).toHaveText(
      published.map(({ titulo }) => titulo),
    );
    await expect(
      page.getByRole("button", {
        name: /Ativar modo (claro|escuro)|Switch to (light|dark) mode/i,
      }),
    ).toHaveCount(0);
  }
});

test("the timeline waits for its intro and award cards enter during the final letters", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const projectInterval = await page
    .locator('[data-projects-intro] [aria-hidden="true"]')
    .evaluate((element) => element.style.getPropertyValue("--letter-interval"));

  for (const [introSelector, itemSelector] of [
    [".experience-intro", ".experience-story"],
    [".awards-intro", "#premios .section-reveal-card"],
  ]) {
    const intro = page.locator(introSelector);
    const writing = intro.locator("[data-typewriting]");
    const item = page.locator(itemSelector).first();
    await expect(writing).toHaveAttribute("data-typewriting", "pending", {
      timeout: 10000,
    });
    if (introSelector === ".awards-intro") {
      await expect(writing).toHaveCSS("--letter-interval", "12ms");
    } else {
      await expect(writing).toHaveCSS("--letter-interval", projectInterval);
    }
    await writing.locator("../..").evaluate((scene) => {
      scene.scrollIntoView({ block: "center", behavior: "instant" });
    });
    await expect(writing).toHaveAttribute("data-typewriting", "playing", {
      timeout: 10000,
    });
    await item.evaluate((element) => {
      const { top } = element.getBoundingClientRect();
      window.scrollBy({
        top: top - window.innerHeight * 0.85,
        behavior: "instant",
      });
    });
    await expect(writing).not.toHaveAttribute("data-typewriting-complete");
    await expect(item).toHaveCSS("visibility", "hidden");
    if (introSelector === ".experience-intro") {
      await expect(item).toHaveAttribute("data-experience-sequence", "pending");
    } else {
      const typingCompleteAtReveal = await item.evaluate(
        (card) =>
          new Promise((resolve) => {
            const intro = card
              .closest("section")
              .querySelector(".awards-intro [data-typewriting]");
            const observer = new MutationObserver(checkReveal);
            function checkReveal() {
              if (card.dataset.reveal !== "playing") return;
              observer.disconnect();
              resolve(intro.hasAttribute("data-typewriting-complete"));
            }
            observer.observe(card, { attributeFilter: ["data-reveal"] });
            checkReveal();
          }),
      );
      expect(typingCompleteAtReveal).toBe(false);
    }
    await expect(writing).toHaveAttribute("data-typewriting-complete", "", {
      timeout: 10000,
    });
    await expect(item).toHaveCSS("visibility", "visible");
    if (introSelector === ".awards-intro") {
      await expect(item).toHaveCSS("animation-name", "project-card-enter");
      await expect(item).toHaveCSS("animation-duration", "0.28s");
      const light = await item.evaluate(
        (card) => getComputedStyle(card, "::after").animationName,
      );
      expect(light).toBe("project-starlight");
    }
  }
});

test("editorial landing retains published copy and responsive layout", async ({
  page,
}, info) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const site = await (await page.request.get("/api/site")).json();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Fernanda Gabriela.",
  );
  await expect(page.locator("#sobre")).toHaveAccessibleName("Sobre mim");
  await expect(page.locator("#sobre h2")).toHaveCount(0);
  await expect(
    page.locator("#inicio").getByText(site.heroTitle, { exact: true }),
  ).toBeVisible();
  const projects = page
    .locator("#inicio")
    .getByRole("link", { name: "Conheça meus projetos" });
  await expect(projects).toHaveAttribute("href", "#projetos");
  await expect(projects).toHaveCSS("background-color", "rgb(255, 195, 224)");
  const sections = page.locator("main section[id]");
  await expect(sections).toHaveCount(8);
  expect(
    await sections.evaluateAll((sections) => sections.map(({ id }) => id)),
  ).toEqual([
    "inicio",
    "sobre",
    "projetos",
    "experiencias",
    "premios",
    "competencias",
    "educacao",
    "contato",
  ]);
  await expect(
    page.locator('#sobre article[aria-hidden="false"]'),
  ).toContainText("A minha ambição de entender o mundo");
  await expect(
    page.getByRole("region", { name: "Projetos de tecnologia", exact: true }),
  ).toBeVisible();
  const resume = page
    .locator("#inicio")
    .getByRole("link", { name: "Currículo", exact: true });
  const footerResume = page
    .locator("#contato")
    .getByRole("link", { name: "Currículo", exact: true });
  const resumeHref = await resume.getAttribute("href");
  await expect(footerResume).toHaveAttribute("href", resumeHref);
  await expect(resume).toHaveAttribute("download", "");
  await expect(footerResume).toHaveAttribute("download", "");
  const buttonRadius = await footerResume.evaluate(
    (link) => getComputedStyle(link).borderRadius,
  );
  await expect(resume).toHaveCSS("border-radius", buttonRadius);
  await expect(projects).toHaveCSS("border-radius", buttonRadius);
  const download = await page.request.get(resumeHref);
  expect(download.ok()).toBe(true);
  expect(download.headers()["content-type"]).toContain("application/pdf");
  if (info.project.name === "desktop") {
    await page.locator('.site-nav-desktop a[href="#sobre"]').click();
    await expect(page).toHaveURL(/#sobre$/);
    await page.locator('.site-nav-desktop a[href="#premios"]').click();
    await expect(page).toHaveURL(/#premios$/);
    await expect(page.locator("#premios .awards-intro")).toBeInViewport();
  }
  await expect(page.locator("#educacao")).toContainText(
    "SENAI São Caetano do Sul",
  );
  await expect(page.locator("#educacao")).toContainText(
    "Ensino médio concluído",
  );
  await expect(page.locator("#sobre img")).toHaveCount(0);
  await expect(page.locator("#competencias h2")).toHaveText(
    "Ferramentas e tecnologias",
  );

  if (info.project.name === "mobile") {
    await page.getByRole("button", { name: "Abrir menu", exact: true }).click();
    await page
      .locator("#mobile-navigation")
      .getByRole("link", { name: "Sobre", exact: true })
      .click();
    await expect(page).toHaveURL(/#sobre$/);
    await expect(page.locator("#mobile-navigation")).toHaveCount(0);
    await expect(page.locator("#sobre")).toBeFocused();
    await expect(page.locator("#sobre")).toBeInViewport();
    await page.getByRole("button", { name: "Abrir menu", exact: true }).click();
    await page
      .locator("#mobile-navigation")
      .getByRole("link", { name: "Prêmios", exact: true })
      .click();
    await expect(page).toHaveURL(/#premios$/);
    await expect(page.locator("#premios")).toBeFocused();
    await expect(page.locator("#premios .awards-intro")).toBeInViewport();
  }
  for (const width of info.project.name === "mobile"
    ? [320, 390]
    : [768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  expect(errors).toEqual([]);
});

test("the address and active navigation follow the visible section", async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    // Set the fragment without triggering the browser's native anchor scroll.
    history.replaceState(history.state, "", "#projetos");
  });
  await page.goto("/");
  await expect(page.locator("#projetos")).toBeInViewport();
  await expect(page.locator(".site-header")).toHaveClass(
    /site-header-scrolled/,
  );
  await expect(page).toHaveURL(/#projetos$/);

  await page.locator("#experiencias").evaluate((section) => {
    section.scrollIntoView({ block: "start", behavior: "instant" });
  });
  await expect(page).toHaveURL(/#experiencias$/);

  if (isMobile) await page.getByRole("button", { name: "Abrir menu" }).click();
  const nav = page.locator(
    isMobile ? "#mobile-navigation" : ".site-nav-desktop",
  );
  await expect(nav.locator('[aria-current="location"]')).toHaveAttribute(
    "href",
    "#experiencias",
  );
  if (isMobile) await page.keyboard.press("Escape");

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(page).toHaveURL(/#inicio$/);
  await expect(page.locator("#inicio")).toBeInViewport();
  await expect(nav.locator('[aria-current="location"]')).toHaveCount(0);
});

test("the navbar scrolls through intermediate positions in both directions", async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator("[data-portfolio-opening]")).toBeHidden();

  async function recordScroll(click) {
    await page.evaluate(() => {
      const positions = [window.scrollY];
      const sample = () => positions.push(window.scrollY);
      window.addEventListener("scroll", sample, { passive: true });
      window.scrollPositions = new Promise((resolve) => {
        window.addEventListener(
          "scrollend",
          () => {
            window.removeEventListener("scroll", sample);
            resolve(positions);
          },
          { once: true },
        );
      });
    });
    await click();
    return page.evaluate(() => window.scrollPositions);
  }

  if (isMobile) await page.getByRole("button", { name: "Abrir menu" }).click();
  const navigation = isMobile ? "#mobile-navigation" : ".site-nav-desktop";
  const down = await recordScroll(() =>
    page.locator(`${navigation} a[href="#contato"]`).click(),
  );
  expect(
    down.some((position) => position > down[0] && position < down.at(-1)),
  ).toBe(true);
  expect(down.at(-1)).toBeGreaterThan(down[0]);
  await expect(page).toHaveURL(/#contato$/);
  await expect(page.locator("#contato")).toBeInViewport();
  if (isMobile) await expect(page.locator("#contato")).toBeFocused();

  const up = await recordScroll(() => page.locator(".site-logo").click());
  expect(up.some((position) => position < up[0] && position > up.at(-1))).toBe(
    true,
  );
  expect(up.at(-1)).toBe(0);
  await expect(page).toHaveURL(/#inicio$/);
});

test("touch navigation remains usable on small phones in both orientations", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "mobile", "Requires a touch viewport");
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of ["/", "/en"]) {
    await page.goto(path);
    for (const viewport of [
      { width: 320, height: 568 },
      { width: 544, height: 320 },
      { width: 568, height: 320 },
      { width: 740, height: 360 },
    ]) {
      await page.setViewportSize(viewport);
      for (const action of await page.locator(".hero-actions a").all()) {
        await expect(action).toBeInViewport({ ratio: 1 });
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(viewport.width);
    }

    const menu = page.locator(".site-menu-button");
    await menu.tap();
    const contact = page.locator('#mobile-navigation a[href="#contato"]');
    await expect(contact).toBeInViewport({ ratio: 1 });
    await contact.tap();
    await expect(page.locator("#contato")).toBeFocused();
    await expect(page).toHaveURL(/#contato$/);

    await page.locator(".work-card").first().tap();
    const dialog = page.getByRole("dialog");
    await expect(dialog.locator(".work-media-frame").first()).toBeInViewport({
      ratio: 1,
    });
    const scroll = dialog.locator(".work-modal-scroll");
    await scroll.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });
    const close = dialog.getByRole("button", {
      name: path === "/en" ? "Close" : "Fechar",
      exact: true,
    });
    await expect(close).toBeInViewport({ ratio: 1 });
    await close.tap();
    await expect(dialog).toHaveCount(0);
  }
});

test("the About brain slide reveals its text while the image is downloading", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  let imageRequested = false;
  let releaseImage;
  const imageGate = new Promise((resolve) => {
    releaseImage = resolve;
  });
  await page.route("**/cerebro-particulas.webp", async (route) => {
    imageRequested = true;
    await imageGate;
    await route.continue();
  });

  try {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const about = page.locator("#sobre");
    await scrollToAboutStep(about, 0);
    await expect.poll(() => imageRequested, { timeout: 10000 }).toBe(true);
    await scrollToAboutStep(about, 1);

    const slide = about.locator('article[aria-hidden="false"]');
    const caption = slide.locator('[data-typewriting="playing"]');
    const lastLetter = caption.locator("[style*='--char-index']").last();
    await expect(caption).toContainText("Ao observar as partes");
    expect(
      await lastLetter.evaluate((letter) =>
        Number.parseFloat(getComputedStyle(letter).animationDelay),
      ),
    ).toBeLessThanOrEqual(1);
    await expect(lastLetter).toHaveCSS("opacity", "1");
    const canvas = slide.locator("canvas");
    await expect(canvas).not.toHaveAttribute("data-formation-started", "");
    releaseImage();
    await expect(canvas).toHaveAttribute("data-formation-started", "");
  } finally {
    releaseImage();
  }
});

test("the About slides advance one step per vertical swipe", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "mobile", "Requires Chromium touch input");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const about = page.locator("#sobre");
  const slide = about.locator('article[aria-hidden="false"]');
  await scrollToAboutStep(about, 0);
  await expect(slide).toContainText("A minha ambição");
  const client = await page.context().newCDPSession(page);
  async function swipe(dy) {
    const { x, y, width, height } = await slide.boundingBox();
    const start = { x: x + width * 0.75, y: y + height * 0.5 };
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [start],
    });
    for (const progress of [0.25, 0.5, 0.75, 1]) {
      await client.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: start.x, y: start.y + dy * progress }],
      });
    }
    await client.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  }

  await swipe(-135);
  await expect(slide).toContainText("Ao observar as partes");
  await swipe(-135);
  await expect(slide).toContainText("soluções");
});

test("education and languages share a responsive section in both locales", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({
    width: info.project.name === "mobile" ? 320 : 1440,
    height: 900,
  });

  for (const [path, title, educationLabel, languageLabel] of [
    ["/", "Educação e idiomas", "Formação", "Idiomas"],
    ["/en", "Education and languages", "Education", "Languages"],
  ]) {
    await page.goto(`${path}#idiomas`);
    const section = page.getByRole("region", { name: title, exact: true });
    const heading = section.getByRole("heading", { level: 2, name: title });
    await expect(heading).toBeVisible();
    expect((await heading.boundingBox()).height).toBeGreaterThan(1);
    const education = section.getByRole("heading", {
      level: 3,
      name: educationLabel,
    });
    const languages = section.getByRole("heading", {
      level: 3,
      name: languageLabel,
    });
    await expect(education).toBeVisible();
    await expect(languages).toBeVisible();
    const badges = section.locator("#idiomas li");
    await expect(badges).toHaveCount(3);
    await expect(badges.first()).toHaveCSS("animation-name", "none");
    await expect(badges.first()).toHaveCSS("opacity", "1");

    const educationBox = await education.boundingBox();
    const languagesBox = await languages.boundingBox();
    const lastSchool = await section.locator("article").last().boundingBox();
    expect(languagesBox.x).toBeCloseTo(educationBox.x);
    expect(languagesBox.y).toBeGreaterThan(lastSchool.y + lastSchool.height);
    expect(languagesBox.x + languagesBox.width).toBeLessThanOrEqual(
      await page.evaluate(() => innerWidth),
    );
  }
});

test("education courses and language badges enter in a cascade", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");

  const section = page.locator("#educacao");
  const courses = section.locator("article");
  await courses.first().scrollIntoViewIfNeeded();
  await expect(courses.first()).toHaveCSS("animation-delay", "0.11s");
  await courses.last().scrollIntoViewIfNeeded();
  await expect(courses.last().locator("div")).toHaveCSS(
    "animation-delay",
    "0.22s",
  );

  const badges = section.locator("#idiomas li");
  await badges.last().scrollIntoViewIfNeeded();
  for (const [index, delay] of ["0.14s", "0.225s", "0.31s"].entries()) {
    await expect(badges.nth(index)).toHaveCSS("animation-delay", delay);
    await expect(badges.nth(index)).toHaveCSS("opacity", "1");
  }
});

test("the contact text types in order on scroll and honors reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");

  const heading = page.locator("#contact-title");
  const visual = heading.locator("[aria-hidden=true]");
  const letters = visual.locator("[style*='--char-index']");
  const description = page.locator(".contact-description");
  const descriptionVisual = description.locator("[aria-hidden=true]");
  const descriptionLetters = descriptionVisual.locator(
    "[style*='--char-index']",
  );
  await expect(heading).toHaveAccessibleName("Vamos construir algo juntos?");
  await expect(visual).toHaveAttribute("data-typewriting", "pending");
  await expect(letters.first()).toHaveCSS("opacity", "0");
  await expect(descriptionLetters.first()).toHaveCSS("opacity", "0");

  await heading.scrollIntoViewIfNeeded();
  await expect(visual).toHaveAttribute("data-typewriting", "playing");
  await expect(letters.first()).toHaveCSS("animation-delay", "0s");
  await expect(letters.last()).not.toHaveCSS("animation-delay", "0s");
  await expect(letters.last()).toHaveCSS("opacity", "1");
  await description.scrollIntoViewIfNeeded();
  await expect(descriptionVisual).toHaveAttribute(
    "data-typewriting",
    "playing",
  );
  const animationDelay = (element) =>
    Number.parseFloat(getComputedStyle(element).animationDelay);
  expect(
    await descriptionLetters.first().evaluate(animationDelay),
  ).toBeGreaterThan(await letters.last().evaluate(animationDelay));
  await expect(descriptionLetters.last()).toHaveCSS("opacity", "1");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(letters.last()).toHaveCSS("animation-name", "none");
  await expect(letters.last()).toHaveCSS("opacity", "1");
  await expect(descriptionLetters.last()).toHaveCSS("animation-name", "none");
  await expect(descriptionLetters.last()).toHaveCSS("opacity", "1");
});

test("the hero letters tilt under the mouse and honor reduced motion", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "Requires a mouse");
  await page.goto("/");
  const letters = page.locator(".hero-name .hero-name-letter");
  const letter = letters.nth(1);
  const face = letter.locator(".hero-name-face");
  const following = letters.nth(2).locator(".hero-name-face");
  const transform = (element) => getComputedStyle(element).transform;
  const resting = await face.evaluate(transform);
  const followingResting = await following.evaluate(transform);

  await letter.hover();
  await expect.poll(() => face.evaluate(transform)).not.toBe(resting);
  await expect
    .poll(() => following.evaluate(transform))
    .not.toBe(followingResting);
  await page.mouse.move(0, 0);
  await expect(face).toHaveCSS("transform", resting);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await letter.hover();
  await expect(face).toHaveCSS("transform", resting);
});

test("project dialog traps focus and restores focus", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const trigger = page.getByRole("button", {
    name: "Ver detalhes de Lector Hub",
    exact: true,
  });
  await trigger.click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Fechar", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("Tab");
    expect(
      await dialog.evaluate((el) => el.contains(document.activeElement)),
    ).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});
