import { expect, test } from "@playwright/test";

function isPortraitDrawn(portrait) {
  return portrait.evaluate((canvas) => {
    const { data } = canvas
      .getContext("2d")
      .getImageData(0, 0, canvas.width, canvas.height);
    return data.some((channel, index) => index % 4 === 3 && channel > 0);
  });
}

function readCanvas(canvas) {
  return canvas.evaluate((element) => {
    const { data } = element
      .getContext("2d")
      .getImageData(0, 0, element.width, element.height);
    let checksum = 0;
    for (const pixel of new Uint32Array(data.buffer)) {
      checksum = Math.imul(checksum ^ pixel, 16777619);
    }
    return checksum;
  });
}

test("particle portrait draws within the opening at desktop and mobile widths", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const portrait = page.getByRole("img", {
    name: "Retrato de Fernanda Gabriela em partículas",
  });
  const stage = page.locator(".hero-stage");
  await expect.poll(() => isPortraitDrawn(portrait)).toBe(true);
  const canvasBox = await portrait.boundingBox();
  const stageBox = await stage.boundingBox();
  expect(canvasBox.height).toBeLessThanOrEqual(stageBox.height + 1);
  expect(canvasBox.width).toBeLessThanOrEqual(stageBox.width + 1);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
  await expect(
    page.getByRole("button", { name: "Pausar animação" }),
  ).toHaveCount(0);
  await expect(page.locator(".hero-portrait-control")).toBeDisabled();
});

test("the portrait ripples on click, tap, and keyboard activation", async ({
  isMobile,
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const portrait = page.locator(".hero-portrait");
  const room = page.locator(".hero-room");
  const control = page.locator(".hero-stage").getByRole("button", {
    name: "Animar retrato em partículas",
  });
  await expect.poll(() => isPortraitDrawn(portrait)).toBe(true);
  await expect(page.locator(".hero-portrait-control")).toBeDisabled();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(control).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "Pausar animação" }),
  ).toHaveCount(0);

  const readPortrait = () => readCanvas(portrait);
  const readRoom = () => readCanvas(room);
  const { width, height } = await control.boundingBox();
  const position = { x: width / 2, y: height / 2 };

  if (!isMobile) {
    const roomAtRest = await readRoom();
    await control.hover({ position: { x: width * 0.25, y: height * 0.25 } });
    await expect.poll(readRoom).not.toBe(roomAtRest);
    await control.hover({ position });
    await expect.poll(readRoom).toBe(roomAtRest);
  }

  const restingPortrait = await readPortrait();
  if (isMobile) await control.tap({ position });
  else await control.click({ position });
  await expect.poll(readPortrait).not.toBe(restingPortrait);
  await expect.poll(readPortrait).toBe(restingPortrait);

  if (!isMobile) {
    await control.press("Enter");
    await expect.poll(readPortrait).not.toBe(restingPortrait);
    await expect.poll(readPortrait).toBe(restingPortrait);
  }
});
