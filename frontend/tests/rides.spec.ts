import { expect, test } from "@playwright/test";

import {
  airport,
  chooseLocation,
  mockServices,
  rice,
  rideID,
  ridePath,
  signInAsFixture,
} from "./fixtures";
test("signing out removes cached people and notes", async ({ page }) => {
  await mockServices(page, { value: true });
  await signInAsFixture(page);

  await expect(page.getByText("Private pickup instructions")).toBeVisible();
  await page.getByRole("link", { name: "View ride from Rice to IAH" }).click();
  await expect(page.getByText("Private pickup instructions")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /People on this ride/ }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Profile", exact: true }).click();
  await page.getByRole("button", { name: "Sign out" }).click();

  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("link", { name: "View ride from Rice to IAH" }),
  ).toBeVisible();
  await expect(page.getByText("Private pickup instructions")).toHaveCount(0);
  await page.getByRole("link", { name: "View ride from Rice to IAH" }).click();
  await expect(page.getByText("Private pickup instructions")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: /People on this ride/ }),
  ).toHaveCount(0);
  await expect(page.getByText("Alice Driver")).toHaveCount(0);
});

test("a gated page visited after signing out still offers sign-in", async ({
  page,
}) => {
  await mockServices(page, { value: true });
  await signInAsFixture(page);
  await page.getByRole("link", { name: "Profile", exact: true }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/");

  await page.getByRole("link", { name: "Profile", exact: true }).click();
  await expect(page).toHaveURL("/login?next=%2Fprofile");
});

test("a gated page reached without a session asks you to sign in, and remembers where", async ({
  page,
}) => {
  await mockServices(page, { value: true });
  await page.goto("/profile");

  await expect(page).toHaveURL("/login?next=%2Fprofile");
  await expect(
    page.getByRole("button", { name: "Sign in with Google" }),
  ).toBeVisible();

  await expect(
    page.getByRole("main").getByRole("link", { name: "Find a ride" }),
  ).toBeVisible();
});

test("missing profile completes onboarding before returning to the ride", async ({
  page,
}) => {
  const profileExists = { value: false };
  const calls = await mockServices(page, profileExists);
  await signInAsFixture(page);
  await page.goto(ridePath);

  await expect(page).toHaveURL(`/onboarding?next=${encodeURIComponent(ridePath)}`);
  expect(calls.joinCalls()).toBe(0);
  await page.getByLabel("First name").fill("Viewer");
  await page.getByLabel("Last name").fill("Student");
  await page.getByRole("button", { name: "Finish profile" }).click();

  await expect(page).toHaveURL(ridePath);
  await expect(
    page.getByRole("button", { name: "Join this ride" }),
  ).toBeVisible();
  expect(calls.joinCalls()).toBe(0);
});

/** Picks a location from the pointer-device filter listbox. */

test("guests filter rides, recover from an empty result, and sign in to join", async ({
  page,
}) => {
  await mockServices(page, { value: true });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await expect(
    page.getByRole("link", { name: "View ride from Rice to IAH" }),
  ).toBeVisible();

  // At this width with a mouse the filter is our own listbox, not a <select>,
  // so it is driven the way a visitor drives it.
  await chooseLocation(page, "From", airport.title);
  await expect(
    page.getByRole("heading", { name: "No rides on this route yet" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByLabel("From", { exact: true })).toHaveText(
    /Anywhere/,
  );
  await expect(
    page.getByRole("link", { name: "View ride from Rice to IAH" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Clear filters" }),
  ).toHaveCount(0);

  await chooseLocation(page, "From", airport.title);
  await chooseLocation(page, "To", rice.title);
  await page
    .getByRole("button", { name: "Swap departure and arrival" })
    .click();
  await page.getByRole("link", { name: "View ride from Rice to IAH" }).click();
  await expect(
    page.getByRole("heading", { name: /People on this ride/ }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Sign in to join" }).click();
  await expect(page).toHaveURL(
    new RegExp("/login\\?next=" + encodeURIComponent(ridePath)),
  );
  await expect(
    page.getByRole("button", { name: "Sign in with Google" }),
  ).toBeVisible();
});

test("mobile posting validates the route and saves the form fields", async ({
  page,
}) => {
  const calls = await mockServices(page, { value: true });
  await page.setViewportSize({ width: 375, height: 812 });
  await signInAsFixture(page);
  await expect(
    page.getByRole("link", { name: "View ride from Rice to IAH" }),
  ).toBeVisible();
  await page
    .getByRole("navigation")
    .getByRole("link", { name: "Post a ride" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Post a ride", exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/Visible to anyone with a Rice account/)).toBeVisible();
  await expect(page.getByText(/Once riders join, you’ll see each other’s contact info/)).toBeVisible();
  await page.getByLabel("Leaving from").selectOption(rice.id);
  await page.getByLabel("Going to").selectOption(rice.id);
  await page.getByLabel("Departure date and time").fill("2099-11-20T14:00");
  await page.getByLabel("Total seats, including you").fill("4");
  await page
    .getByLabel("Notes for riders (optional)")
    .fill("Meet at the main gate.");
  await page.getByRole("button", { name: "Post ride", exact: true }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Choose different departure and arrival locations.",
  );
  expect(calls.created).toHaveLength(0);

  await page.getByLabel("Going to").selectOption(airport.id);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Post ride", exact: true }).click();
  await expect(page).toHaveURL(ridePath);
  expect(calls.created).toHaveLength(1);
  expect(calls.created[0]).toMatchObject({
    departureLocationId: rice.id,
    arrivalLocationId: airport.id,
    capacity: 4,
    notes: "Meet at the main gate.",
  });
  await expect(page.getByText("Meet at the main gate.")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Edit ride", exact: true }),
  ).toBeVisible();
});

test.describe("from the West Coast", () => {
  test.use({ timezoneId: "America/Los_Angeles" });

  test("rides are posted, read and edited in Houston time", async ({
    page,
  }) => {
    const calls = await mockServices(page, { value: true });
    // Phone width renders native selects, which selectOption can drive.
    await page.setViewportSize({ width: 375, height: 812 });
    await signInAsFixture(page);
    await page.goto("/rides/new");
    await page.getByLabel("Leaving from").selectOption(rice.id);
    await page.getByLabel("Going to").selectOption(airport.id);
    await page.getByLabel("Departure date and time").fill("2099-11-20T14:00");
    await page.getByLabel("Total seats, including you").fill("4");
    await page.getByRole("button", { name: "Post ride", exact: true }).click();

    // 2 PM CST, not 2 PM Pacific.
    await expect(page).toHaveURL(ridePath);
    expect(calls.created[0].departureTime).toBe("2099-11-20T20:00:00Z");
    await expect(
      page.getByRole("main").getByText("2:00 PM", { exact: true }),
    ).toBeVisible();

    await page.getByRole("link", { name: "Edit ride", exact: true }).click();
    await expect(page.getByLabel("Departure date and time")).toHaveValue(
      "2099-11-20T14:00",
    );
  });
});

test("joining shows contact details and allows leaving", async ({ page }) => {
  const calls = await mockServices(page, { value: true });
  await signInAsFixture(page);
  await page.goto(ridePath);
  await expect(page.getByText("(713) 555-0199")).toHaveCount(0);
  await expect(page.getByText(/see each other’s contact info on this page/)).toBeVisible();
  await page.getByRole("button", { name: "Join this ride" }).click();
  await expect(page.getByText("You joined this ride.")).toBeVisible();
  await expect(page.getByText("(713) 555-0199")).toBeVisible();
  expect(calls.joinCalls()).toBe(1);
  await page.getByRole("button", { name: "Leave ride" }).click();
  await expect(page.getByText("You left this ride.")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Join this ride" }),
  ).toBeEnabled();
});

test("owners edit rides and must confirm cancellation; history is keyboard accessible", async ({
  page,
}) => {
  const calls = await mockServices(page, { value: true }, { role: "owner" });
  await page.setViewportSize({ width: 375, height: 812 });
  await signInAsFixture(page);
  await page.goto(ridePath);
  await page.getByRole("link", { name: "Edit ride", exact: true }).click();
  await page
    .getByLabel("Notes for riders (optional)")
    .fill("Updated pickup location.");
  await page.getByRole("button", { name: "Save ride", exact: true }).click();
  await expect(page.getByText("Updated pickup location.")).toBeVisible();
  expect(calls.updated).toHaveLength(1);

  await page.getByRole("button", { name: "Cancel ride", exact: true }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog.getByRole("button", { name: "Keep ride" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  expect(calls.cancelCalls()).toBe(0);
  await expect(
    page.getByRole("button", { name: "Cancel ride", exact: true }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Cancel ride", exact: true }).click();
  await dialog
    .getByRole("button", { name: "Cancel ride", exact: true })
    .click();
  await expect(page.getByText("Ride canceled.")).toBeVisible();
  expect(calls.cancelCalls()).toBe(1);

  await page.getByRole("link", { name: "My rides", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "No upcoming rides" }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Upcoming", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("tab", { name: "Past & canceled" }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toContainText("Canceled");
  await expect(
    page.getByRole("link", { name: "View ride from Rice to IAH" }),
  ).toBeVisible();
});

test("posting requires a phone number and profile updates unblock it", async ({
  page,
}) => {
  await mockServices(page, { value: true }, { phone: "" });
  await page.setViewportSize({ width: 375, height: 812 });
  await signInAsFixture(page);
  await page.goto("/rides/new");

  // With no phone on the profile the form asks for one. The submit button
  // stays enabled on purpose: the reason is given on submit, where it can be
  // read, rather than by a dead button that explains nothing.
  await expect(page.getByLabel("Phone number")).toBeVisible();
  await expect(
    page.getByText(/save this number to your profile.*past and canceled rides/),
  ).toBeVisible();
  await page.getByLabel("Leaving from").selectOption(rice.id);
  await page.getByLabel("Going to").selectOption(airport.id);
  await page.getByLabel("Departure date and time").fill("2099-11-20T14:00");
  await page.getByLabel("Total seats, including you").fill("4");
  await page.getByRole("button", { name: "Post ride", exact: true }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Add a phone number so riders can reach you.",
  );

  await page
    .getByRole("navigation")
    .getByRole("link", { name: "Profile", exact: true })
    .click();
  // Both this page and the one we came from label a field "Phone number", so
  // wait for the profile to arrive before typing into it.
  await expect(
    page.getByRole("heading", { name: "Your profile" }),
  ).toBeVisible();
  await expect(
    page.getByText(/latest number.*past and canceled rides/),
  ).toBeVisible();
  await page.getByLabel("Phone number").fill("7135550123");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status")).toHaveText("Profile saved.");

  await page
    .getByRole("navigation")
    .getByRole("link", { name: "Post a ride" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Post a ride", exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Phone number")).toHaveCount(0);
});

for (const state of ["full", "cancelled", "past"] as const) {
  test(`${state} rides cannot be joined`, async ({ page }) => {
    await mockServices(page, { value: true }, { state });
    await signInAsFixture(page);
    await page.goto(ridePath);
    if (state === "cancelled") {
      await expect(
        page.getByRole("heading", { name: "Ride details" }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Join this ride" }),
      ).toHaveCount(0);
      await expect(page.getByText("Canceled", { exact: true })).toBeVisible();
      await expect(page.getByText("1 of 3 open")).toBeVisible();
    } else {
      const name = state === "full" ? "Ride is full" : "Join this ride";
      await expect(page.getByRole("button", { name })).toBeDisabled();
    }
  });
}

test("a failed ride lookup can be retried", async ({ page }) => {
  await mockServices(page, { value: true });
  await page.route("**/ListRides", async (route) => {
    await route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({
        code: "unavailable",
        message: "Rides temporarily unavailable",
      }),
    });
  });
  await page.goto("/");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Rides didn’t load",
  );
  await page.unroute("**/ListRides");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(
    page.getByRole("link", { name: "View ride from Rice to IAH" }),
  ).toBeVisible();
});

test("a ride is addressed by its short code, not its raw id", async ({
  page,
}) => {
  await mockServices(page, { value: true });

  await page.goto("/");
  await page.getByRole("link", { name: "View ride from Rice to IAH" }).click();
  await expect(page).toHaveURL(/\/rides\/[A-Za-z0-9_-]{22}$/);

  await page.goto(`/rides/${rideID}`);
  await expect(
    page.getByRole("heading", { name: "Ride not found" }),
  ).toBeVisible();
});

test("a code that spells a route name is still just a ride", async ({
  page,
}) => {
  await mockServices(page, { value: true });
  await signInAsFixture(page);
  // rideCode("9dec0cba-f33f-45eb-ac61-137ec8a8948a"). Hex ids could never
  // begin with "new"; base64url ones can, and /rides/new is a real route.
  await page.goto("/rides/newMuvM_ReusYRN-yKiUig");

  await expect(
    page.getByRole("button", { name: "Join this ride" }),
  ).toBeVisible();
  await expect(page.locator('a[aria-current="page"]')).toHaveCount(0);
});
