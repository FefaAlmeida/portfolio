import { expect, test } from "@playwright/test";

for (const path of ["/", "/en"]) {
  test(`the monogram draws again after reloading ${path}`, async ({ page }) => {
    const opening = page.locator("[data-portfolio-opening]");
    await page.goto(path, { waitUntil: "commit" });
    await expect(opening).toBeVisible();
    await expect(opening).toBeHidden();

    await page.reload({ waitUntil: "commit" });
    await expect(opening).toBeVisible();
    await expect(opening).toBeHidden();
  });
}

test("the opening respects reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const opening = page.locator("[data-portfolio-opening]");
  await expect(opening).toBeAttached();
  await expect(opening).toBeHidden();
});
