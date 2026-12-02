import { expect, test } from "@playwright/test";

import {
  airport,
  mockServices,
  rice,
  ridePath,
  signInAsFixture,
  trip,
} from "./fixtures";

test.use({ viewport: { width: 375, height: 812 } });

test("ride filters survive returning from a ride and reloading", async ({ page }) => {
  await mockServices(page, { value: true });
  await page.goto("/");
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
  }).format(new Date(trip.departureTime));
  await page.getByLabel("From", { exact: true }).selectOption(rice.id);
  await page.getByLabel("To", { exact: true }).selectOption(airport.id);
  await page.getByLabel("Date", { exact: true }).fill(date);
  await page.getByRole("link", { name: "View ride from Rice to IAH" }).click();
  await page
    .getByRole("main")
    .getByRole("link", { name: "Find a ride" })
    .click();

  await expect(page.getByLabel("From", { exact: true })).toHaveValue(rice.id);
  await expect(page.getByLabel("To", { exact: true })).toHaveValue(airport.id);
  await expect(page.getByLabel("Date", { exact: true })).toHaveValue(date);
  await page.reload();
  await expect(page.getByLabel("From", { exact: true })).toHaveValue(rice.id);
  await expect(page.getByLabel("To", { exact: true })).toHaveValue(airport.id);
  await expect(page.getByLabel("Date", { exact: true })).toHaveValue(date);

  await page.getByRole("button", { name: "Swap departure and arrival" }).click();
  await expect(page.getByLabel("From", { exact: true })).toHaveValue(airport.id);
  await expect(page.getByLabel("To", { exact: true })).toHaveValue(rice.id);
  await page.getByRole("button", { name: "Show all rides" }).click();
  await page.reload();
  await expect(page.getByLabel("From", { exact: true })).toHaveValue("");
  await expect(page.getByLabel("To", { exact: true })).toHaveValue("");
  await expect(page.getByLabel("Date", { exact: true })).toHaveValue("");
});

test("clear filters resets the route and date while rides still show", async ({
  page,
}) => {
  await mockServices(page, { value: true });
  await page.goto("/");
  const clear = page.getByRole("button", { name: "Clear filters" });
  await expect(
    page.getByRole("link", { name: "View ride from Rice to IAH" }),
  ).toBeVisible();
  await expect(clear).toHaveCount(0);

  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
  }).format(new Date(trip.departureTime));
  await page.getByLabel("Date", { exact: true }).fill(date);
  await expect(
    page.getByRole("button", { name: "Show any date" }),
  ).toBeVisible();
  await expect(clear).toHaveCount(0);

  await page.getByLabel("From", { exact: true }).selectOption(rice.id);
  await page.getByLabel("To", { exact: true }).selectOption(airport.id);
  await expect(
    page.getByRole("link", { name: "View ride from Rice to IAH" }),
  ).toBeVisible();

  await clear.click();
  await expect(page.getByLabel("From", { exact: true })).toHaveValue("");
  await expect(page.getByLabel("To", { exact: true })).toHaveValue("");
  await expect(page.getByLabel("Date", { exact: true })).toHaveValue("");
  await expect(clear).toHaveCount(0);
  await expect(page.getByLabel("From", { exact: true })).toBeFocused();

  await page.reload();
  await expect(
    page.getByRole("link", { name: "View ride from Rice to IAH" }),
  ).toBeVisible();
  await expect(page.getByLabel("From", { exact: true })).toHaveValue("");
  await expect(clear).toHaveCount(0);
});

for (const width of [320, 375, 568]) {
  test(`long rider names fit the ride details at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 568 });
    const firstName = "A".repeat(100);
    const lastName = "B".repeat(100);
    await mockServices(
      page,
      { value: true },
      { role: "owner", firstName, lastName },
    );
    await signInAsFixture(page);
    await page.goto(ridePath);
    await expect(
      page.getByText(`${firstName} ${lastName}`, { exact: true }),
    ).toBeVisible();

    const pageWidth = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(pageWidth).toBeLessThanOrEqual(width);
  });
}

test("the footer stays above the tabs with an iPhone bottom safe area", async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setSafeAreaInsetsOverride", {
    insets: { bottom: 34 },
  });
  await page.goto("/about");
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight),
  );
  const about = await page
    .getByRole("contentinfo")
    .getByRole("link", { name: "About" })
    .boundingBox();
  const tabs = await page.getByRole("navigation", { name: "Main" }).boundingBox();
  if (!about || !tabs) throw new Error("Footer and mobile tabs must be visible");
  expect(about.y + about.height).toBeLessThanOrEqual(tabs.y);
});
