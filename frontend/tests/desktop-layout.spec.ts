import { expect, test, type Page } from "@playwright/test";

import { mockServices, ridePath, signInAsFixture } from "./fixtures";

function brandLeft(page: Page) {
  return page
    .locator('header a[aria-label="Rice Carpool home"]')
    .evaluate((element) => element.getBoundingClientRect().left);
}

for (const height of [320, 900]) {
  test(`location dropdowns preserve page alignment at desktop height ${height}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height });
    await mockServices(page, { value: true });
    await page.goto("/");
    await expect(
      page.getByRole("link", { name: "View ride from Rice to IAH" }),
    ).toBeVisible();

    for (const label of ["From", "To"]) {
      const before = await brandLeft(page);
      await page.getByRole("combobox", { name: label, exact: true }).click();
      await expect(page.getByRole("listbox")).toBeVisible();
      await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
      expect(await brandLeft(page)).toBeCloseTo(before, 3);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("listbox")).toHaveCount(0);
      await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
      expect(await brandLeft(page)).toBeCloseTo(before, 3);
    }
  });
}

test("the cancel-ride dialog preserves page alignment", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 320 });
  await mockServices(page, { value: true }, { role: "owner" });
  await signInAsFixture(page);
  await page.goto(ridePath);
  await expect(
    page.getByRole("button", { name: "Cancel ride", exact: true }),
  ).toBeVisible();
  const before = await brandLeft(page);
  await page.getByRole("button", { name: "Cancel ride", exact: true }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
  expect(await brandLeft(page)).toBeCloseTo(before, 3);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
  expect(await brandLeft(page)).toBeCloseTo(before, 3);
});
