import { expect, test } from "@playwright/test";

import {
  airport,
  chooseLocation,
  mockServices,
  ridePath,
  setFixtureSession,
  signInAsFixture,
} from "./fixtures";

test.use({ viewport: { width: 1280, height: 900 } });

test("posting from the main navigation has no return controls", async ({ page }) => {
  await mockServices(page, { value: true });
  await signInAsFixture(page);
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Post a ride", exact: true })
    .click();
  await expect(page).toHaveURL("/rides/new");
  await expect(page.getByRole("heading", { name: "Post a ride" })).toBeVisible();
  const main = page.getByRole("main");
  await expect(main.getByRole("link", { name: "Find a ride" })).toHaveCount(0);
  await expect(main.getByRole("link", { name: "Back to results" })).toHaveCount(0);
  await expect(main.getByRole("link", { name: "Cancel", exact: true })).toHaveCount(0);
  await page.reload();
  await expect(main.getByRole("link", { name: "Cancel", exact: true })).toHaveCount(0);
  await expect(main.getByRole("button", { name: "Post ride", exact: true })).toBeVisible();
});

test("posting from an empty search returns to the filtered results", async ({ page }) => {
  await mockServices(page, { value: true });
  await signInAsFixture(page);
  await chooseLocation(page, "From", airport.title);
  await expect(page.getByRole("heading", { name: "No rides on this route yet" })).toBeVisible();
  await page.getByRole("link", { name: "Post a ride on this route" }).click();
  await expect(page).toHaveURL("/rides/new?from=search");
  await expect(page.getByRole("link", { name: "Back to results" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Cancel", exact: true })).toHaveCount(0);
  await page.reload();
  await page.getByRole("link", { name: "Back to results" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("combobox", { name: "From", exact: true })).toContainText(airport.title);
  await expect(page.getByRole("heading", { name: "No rides on this route yet" })).toBeVisible();
});

test("the posting prompt below results also carries the search context", async ({ page }) => {
  await mockServices(page, { value: true });
  await signInAsFixture(page);
  await page.getByRole("link", { name: "Post a ride on this route" }).click();
  await expect(page).toHaveURL("/rides/new?from=search");
  await expect(page.getByRole("link", { name: "Back to results" })).toBeVisible();
});

test("search context survives the sign-in handoff with posting instructions", async ({ page }) => {
  await mockServices(page, { value: true });
  const destination = "/rides/new?from=search";
  const login = `/login?next=${encodeURIComponent(destination)}`;
  await page.goto(destination);
  await expect(page).toHaveURL(login);
  await expect(page.getByText("Use your Rice Google account to post a ride.")).toBeVisible();
  await page.getByRole("button", { name: "Continue with Rice Google" }).click();
  await expect(page).toHaveURL(/\/mock-auth\/auth\/v1\/authorize/);
  await page.goto(login);
  expect(await page.evaluate(() => sessionStorage.getItem("carpool-return-to"))).toBe(destination);
  await setFixtureSession(page);
  await page.goto("/");
  await expect(page).toHaveURL(destination);
  await page.reload();
  await expect(page.getByRole("link", { name: "Back to results" })).toBeVisible();
});

test("Find a ride works after the sign-in handoff", async ({ page }) => {
  await mockServices(page, { value: true });
  const destination = "/rides/new";
  await page.goto(`/login?next=${encodeURIComponent(destination)}`);
  await page.evaluate(
    ([key, value]) => sessionStorage.setItem(key, value),
    ["carpool-return-to", destination],
  );
  await setFixtureSession(page);
  await page.goto("/");
  await expect(page).toHaveURL(destination);
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Find a ride", exact: true })
    .click();
  await expect(page.getByRole("combobox", { name: "From", exact: true })).toBeVisible();
  await expect(page).toHaveURL("/");
});

test("signing in from the board sends a new student to onboarding", async ({ page }) => {
  await mockServices(page, { value: false });
  await page.goto("/login");
  await page.getByRole("button", { name: "Continue with Rice Google" }).click();
  await expect(page).toHaveURL(/\/mock-auth\/auth\/v1\/authorize/);
  await page.goto("/login");
  await setFixtureSession(page);
  await page.goto("/");
  await expect(page).toHaveURL(`/onboarding?next=${encodeURIComponent("/")}`);
  await page.getByLabel("First name").fill("Viewer");
  await page.getByLabel("Last name").fill("Student");
  await page.getByRole("button", { name: "Finish profile" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("combobox", { name: "From", exact: true })).toBeVisible();
});

test("the board waits for the signed-in student's profile check", async ({ page }) => {
  await mockServices(page, { value: false });
  await page.goto("/login");
  await setFixtureSession(page);

  const profileResponse = Promise.withResolvers<void>();
  await page.route("**/mock-api/**/GetUser", async (route) => {
    await profileResponse.promise;
    await route.fallback();
  });
  const profileRequest = page.waitForRequest("**/mock-api/**/GetUser");
  await page.goto("/");
  await profileRequest;

  try {
    await expect(page.getByRole("main").getByRole("status")).toHaveText("Loading…");
    await expect(page.getByRole("combobox", { name: "From", exact: true })).toHaveCount(0);
  } finally {
    profileResponse.resolve();
  }

  await expect(page).toHaveURL(`/onboarding?next=${encodeURIComponent("/")}`);
  await expect(page.getByRole("heading", { name: "Complete your profile" })).toBeVisible();
});

test("search context survives profile onboarding", async ({ page }) => {
  await mockServices(page, { value: false });
  await signInAsFixture(page);
  const destination = "/rides/new?from=search";
  await page.goto(destination);
  await expect(page).toHaveURL(`/onboarding?next=${encodeURIComponent(destination)}`);
  await page.getByLabel("First name").fill("Viewer");
  await page.getByLabel("Last name").fill("Student");
  await page.getByRole("button", { name: "Finish profile" }).click();
  await expect(page).toHaveURL(destination);
  await page.reload();
  await expect(page.getByRole("link", { name: "Back to results" })).toBeVisible();
});

test("canceling an edit returns to the ride without saving", async ({ page }) => {
  const calls = await mockServices(page, { value: true }, { role: "owner" });
  await signInAsFixture(page);
  await page.goto(`${ridePath}/edit`);
  await expect(page.getByRole("heading", { name: "Edit your ride" })).toBeVisible();
  await page.getByLabel("Notes for riders (optional)").fill("Unsaved draft");
  await page.getByRole("link", { name: "Cancel", exact: true }).click();
  await expect(page).toHaveURL(ridePath);
  await expect(page.getByText("Private pickup instructions")).toBeVisible();
  expect(calls.updated).toHaveLength(0);
});
