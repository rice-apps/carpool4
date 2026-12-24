import { expect, test, type Page } from "@playwright/test";

import { mockServices, ridePath, signInAsFixture } from "./fixtures";

async function notificationSettings(page: Page, enabled: boolean) {
  await page.route("**/notification-settings", (route) =>
    route.fulfill({ json: { emailNotificationsEnabled: enabled } }),
  );
}

test("organizers see email information when posting, editing, and cancelling", async ({ page }) => {
  await mockServices(page, { value: true }, { role: "owner" });
  await notificationSettings(page, true);
  await signInAsFixture(page);

  await page.goto("/rides/new");
  await expect(page.getByText("You’ll get an email when someone joins or leaves your ride.")).toBeVisible();

  await page.goto(`${ridePath}/edit`);
  await expect(page.getByText("Riders will get an email if you change the route or departure time.")).toBeVisible();

  await page.goto(ridePath);
  await page.getByRole("button", { name: "Cancel ride", exact: true }).click();
  await expect(page.getByRole("alertdialog")).toContainText("Riders will get an email about the cancellation");
});

test("joining explains which ride events send emails", async ({ page }) => {
  await mockServices(page, { value: true });
  await notificationSettings(page, true);
  await signInAsFixture(page);
  await page.goto(ridePath);
  await expect(page.getByText("Everyone on this ride will get an email when you join. You’ll see each other’s contact info on this page.")).toBeVisible();
  await page.getByRole("button", { name: "Join this ride", exact: true }).click();
  await expect(page.getByText("You’ll get emails when someone joins or leaves, the route or departure time changes, or the ride is canceled.")).toBeVisible();
});

for (const unavailable of ["disabled", "failed", "missing", "invalid", "loading"]) {
  test(`${unavailable} notification settings never promise emails`, async ({ page }) => {
    await mockServices(page, { value: true }, { role: "owner" });
    await page.route("**/notification-settings", (route) => {
      if (unavailable === "loading") return;
      if (unavailable === "failed") return route.fulfill({ status: 503 });
      if (unavailable === "missing") return route.fulfill({ status: 404 });
      return route.fulfill({
        json: { emailNotificationsEnabled: unavailable === "invalid" ? "true" : false },
      });
    });
    await signInAsFixture(page);

    await page.goto("/rides/new");
    await expect(page.getByRole("heading", { name: "Post a ride" })).toBeVisible();
    await expect(page.getByText("You’ll get an email when someone joins or leaves your ride.")).toHaveCount(0);

    await page.goto(`${ridePath}/edit`);
    await expect(page.getByRole("heading", { name: "Edit your ride" })).toBeVisible();
    await expect(page.getByText("Contact riders directly about your changes.")).toHaveCount(0);
    await expect(page.getByText("Riders will get an email if you change the route or departure time.")).toHaveCount(0);

    await page.goto(ridePath);
    await page.getByRole("button", { name: "Cancel ride", exact: true }).click();
    await expect(page.getByRole("alertdialog")).toBeVisible();
    await expect(page.getByRole("alertdialog")).not.toContainText("Contact riders directly about the cancellation.");
    await expect(page.getByRole("alertdialog")).not.toContainText("will be notified");
    await expect(page.getByRole("alertdialog")).not.toContainText("will get an email");
    await expect(page.getByRole("alertdialog")).not.toContainText("will be emailed");
  });
}
