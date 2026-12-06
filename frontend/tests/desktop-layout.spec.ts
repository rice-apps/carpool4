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

test("the destination menu scrolls only when the locations exceed the available space", async ({ page }) => {
  const locations = Array.from({ length: 12 }, (_, index) => ({
    id: String(index + 1),
    title: `Location ${index + 1}`,
  }));
  await page.setViewportSize({ width: 1280, height: 480 });
  await mockServices(page, { value: true });
  await page.route("**/ListLocations", (route) => route.fulfill({ json: { locations } }));
  await signInAsFixture(page);
  await page.goto("/rides/new");

  const destination = page.getByRole("combobox", { name: "Going to" });
  const menu = page.getByRole("listbox");
  const first = page.getByRole("option", { name: "Location 1", exact: true });
  const last = page.getByRole("option", { name: "Location 12", exact: true });
  await destination.click();
  await expect(menu).toBeInViewport({ ratio: 1 });
  await expect(first).toBeInViewport({ ratio: 1 });
  await expect(last).not.toBeInViewport();
  await menu.hover();
  await page.mouse.wheel(0, 600);
  await expect(last).toBeInViewport({ ratio: 1 });
  await last.click();
  await expect(destination).toHaveText("Location 12");

  await page.setViewportSize({ width: 1280, height: 900 });
  await destination.click();
  await expect(first).toBeInViewport({ ratio: 1 });
  await expect(last).toBeInViewport({ ratio: 1 });
});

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
