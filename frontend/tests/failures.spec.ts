import { expect, test } from "@playwright/test";

import { mockServices, rideID, signInAsFixture } from "./fixtures";

/**
 * What the product does when the server says no. These paths are the ones a
 * person clicking through the app never sees: they need a server that is
 * broken in a particular way, at a particular moment.
 */

const connectError = (status: number, code: string, message: string) => ({
  status,
  contentType: "application/json",
  body: JSON.stringify({ code, message }),
});

test("a ride that is gone says so, instead of offering a retry that cannot work", async ({
  page,
}) => {
  await mockServices(page, { value: true });
  await page.route("**/GetRide", async (route) => {
    await route.fulfill(connectError(404, "not_found", "ride not found"));
  });
  await page.goto(`/rides/${rideID}`);

  await expect(
    page.getByRole("heading", { name: "Ride not found" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toHaveCount(0);
});

test("a refused join shows the server's reason as a sentence", async ({
  page,
}) => {
  await mockServices(page, { value: true });
  await signInAsFixture(page);
  await page.route("**/JoinRide", async (route) => {
    await route.fulfill(
      connectError(
        412,
        "failed_precondition",
        "this ride has already departed",
      ),
    );
  });
  await page.goto(`/rides/${rideID}`);
  await page.getByRole("button", { name: "Join this ride" }).click();

  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "This ride has already departed.",
  );
});

test("a broken join keeps the server's internals off the screen", async ({
  page,
}) => {
  await mockServices(page, { value: true });
  await signInAsFixture(page);
  await page.route("**/JoinRide", async (route) => {
    await route.fulfill(
      connectError(
        500,
        "internal",
        'pq: duplicate key value violates unique constraint "ride_riders_pkey"',
      ),
    );
  });
  await page.goto(`/rides/${rideID}`);
  await page.getByRole("button", { name: "Join this ride" }).click();

  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "The ride couldn’t be updated. Try again.",
  );
  await expect(page.getByText("ride_riders_pkey")).toHaveCount(0);
});

test("a profile that will not load blocks the page and can be recovered", async ({
  page,
}) => {
  await mockServices(page, { value: true });
  await signInAsFixture(page);
  await page.route("**/GetUser", async (route) => {
    await route.fulfill(
      connectError(503, "unavailable", "profiles temporarily unavailable"),
    );
  });
  await page.goto("/rides/new");

  await expect(
    page.getByRole("heading", { name: "We couldn’t load your profile" }),
  ).toBeVisible();
  await page.unroute("**/GetUser");
  await page.getByRole("button", { name: "Try again" }).click();

  await expect(
    page.getByRole("heading", { name: "Post a ride" }),
  ).toBeVisible();
});

test("a permanent failure is asked once; a transient one is retried", async ({
  page,
}) => {
  await mockServices(page, { value: true });
  let lookups = 0;
  await page.route("**/GetRide", async (route) => {
    lookups++;
    await route.fulfill(connectError(404, "not_found", "ride not found"));
  });
  await page.goto(`/rides/${rideID}`);
  await expect(
    page.getByRole("heading", { name: "Ride not found" }),
  ).toBeVisible();
  // A ride that is gone will still be gone on a second ask, so asking again
  // only makes the person wait for an answer that cannot change.
  expect(lookups).toBe(1);

  await page.unroute("**/GetRide");
  lookups = 0;
  await page.route("**/GetRide", async (route) => {
    lookups++;
    await route.fulfill(connectError(503, "unavailable", "ride service down"));
  });
  await page.goto(`/rides/${rideID}`);
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "This ride didn’t load",
  );
  expect(lookups).toBe(2);
});

/*
 * No server response can reach this: protobuf parses every field before a
 * component sees it, and a bad one fails inside the query, where the page's
 * own error UI already handles it. A render throw is a bug, so it has to be
 * injected — here at date formatting, on the ride page only, after the module
 * that formats has already loaded on the homepage.
 */
test("a component that throws mid-render leaves the app usable", async ({
  page,
}) => {
  await mockServices(page, { value: true });
  await page.addInitScript(() => {
    const read = Intl.DateTimeFormat.prototype.formatToParts;
    Intl.DateTimeFormat.prototype.formatToParts = function (value?: number) {
      if (location.pathname.startsWith("/rides/"))
        throw new RangeError("Invalid time value");
      return read.call(this, value);
    };
  });

  await page.goto("/");
  await page.getByRole("link", { name: "View ride from Rice to IAH" }).click();

  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "This page didn’t load",
  );
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "The link is fine. This is a bug on our side.",
  );
  // The shell sits outside the boundary, so the way out is still on screen.
  await expect(
    page.getByRole("link", { name: "Rice Carpool home" }),
  ).toBeVisible();
});
