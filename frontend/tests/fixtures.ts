import { type Page } from "@playwright/test";

import { rideHref } from "../src/lib/rideLink";

export const rideID = "33333333-3333-4333-8333-333333333333";
export const ridePath = rideHref(rideID);
export const viewerID = "44444444-4444-4444-8444-444444444444";
export const rice = {
  id: "11111111-1111-4111-8111-111111111111",
  title: "Rice",
};
export const airport = {
  id: "22222222-2222-4222-8222-222222222222",
  title: "IAH",
};
export const owner = {
  id: "55555555-5555-4555-8555-555555555555",
  firstName: "Alice",
  lastName: "Driver",
};
export const rider = {
  id: "66666666-6666-4666-8666-666666666666",
  firstName: "Bob",
  lastName: "Rider",
};
export const trip = {
  id: rideID,
  departureTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  departureLocation: rice,
  arrivalLocation: airport,
  capacity: 3,
  occupiedSeats: 2,
  status: "RIDE_STATUS_ACTIVE",
};

export type RideInput = {
  departureLocationId: string;
  arrivalLocationId: string;
  departureTime: string;
  capacity: number;
  notes: string;
};

export async function mockServices(
  page: Page,
  profileExists: { value: boolean },
  scenario: {
    role?: "owner" | "visitor";
    phone?: string;
    firstName?: string;
    lastName?: string;
    state?: "full" | "cancelled" | "past";
  } = {},
) {
  let joinCalls = 0;
  let cancelCalls = 0;
  const created: RideInput[] = [];
  const updated: RideInput[] = [];
  let isOwner = scenario.role === "owner";
  let joined = false;
  let profile = {
    id: viewerID,
    firstName: scenario.firstName ?? "Viewer",
    lastName: scenario.lastName ?? "Student",
    phone: scenario.phone ?? "7135550123",
  };
  let currentTrip = {
    ...trip,
    capacity: scenario.state === "full" ? 2 : 3,
    status:
      scenario.state === "cancelled"
        ? "RIDE_STATUS_CANCELLED"
        : "RIDE_STATUS_ACTIVE",
    departureTime:
      scenario.state === "past" ? "2020-01-01T12:00:00Z" : trip.departureTime,
  };
  let notes = "Private pickup instructions";

  await page.route("**/mock-auth/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: "{}",
    });
  });
  await page.route("**/mock-api/**", async (route) => {
    const request = route.request();
    const authenticated =
      request.headers().authorization === "Bearer fixture-token";
    const method = new URL(request.url()).pathname.split("/").at(-1);
    const driver = isOwner ? profile : owner;

    function rideResult() {
      if (!authenticated) return currentTrip;
      // The server fills in contacts on everyone you share the ride with, so
      // they arrive on the riders themselves, not only on the owner.
      const reachable = {
        ...driver,
        ...(isOwner || joined
          ? { phone: "7135550199", email: "driver@rice.edu" }
          : {}),
      };
      return {
        ...currentTrip,
        owner: reachable,
        riders: [reachable, rider, ...(joined ? [profile] : [])],
        notes,
      };
    }

    let result: object;
    let status = 200;
    switch (method) {
      case "notification-settings":
        result = { emailNotificationsEnabled: false };
        break;
      case "ListLocations":
        result = { locations: [rice, airport] };
        break;
      case "ListRides": {
        const input: Partial<RideInput> = request.postDataJSON();
        const matchesFrom =
          !input.departureLocationId ||
          input.departureLocationId === currentTrip.departureLocation.id;
        const matchesTo =
          !input.arrivalLocationId ||
          input.arrivalLocationId === currentTrip.arrivalLocation.id;
        result = {
          rides:
            matchesFrom &&
            matchesTo &&
            currentTrip.status === "RIDE_STATUS_ACTIVE"
              ? [rideResult()]
              : [],
        };
        break;
      }
      case "ListMyRides":
        result = { rides: isOwner || joined ? [rideResult()] : [] };
        break;
      case "GetRide":
        result = { ride: rideResult() };
        break;
      case "GetUser":
        status = profileExists.value ? 200 : 404;
        result = profileExists.value
          ? { user: profile }
          : { code: "not_found", message: "profile not found" };
        break;
      case "UpdateUser": {
        const input: { firstName: string; lastName: string; phone: string } =
          request.postDataJSON();
        profileExists.value = true;
        profile = { ...profile, ...input };
        result = { user: profile };
        break;
      }
      case "CreateRide":
      case "UpdateRide": {
        const input: RideInput = request.postDataJSON();
        (method === "CreateRide" ? created : updated).push(input);
        isOwner = true;
        currentTrip = {
          ...currentTrip,
          departureTime: input.departureTime,
          departureLocation:
            input.departureLocationId === rice.id ? rice : airport,
          arrivalLocation: input.arrivalLocationId === rice.id ? rice : airport,
          capacity: input.capacity,
        };
        notes = input.notes;
        result = { ride: rideResult() };
        break;
      }
      case "JoinRide":
        joinCalls++;
        joined = true;
        currentTrip = {
          ...currentTrip,
          occupiedSeats: currentTrip.occupiedSeats + 1,
        };
        result = { ride: rideResult() };
        break;
      case "LeaveRide":
        joined = false;
        currentTrip = {
          ...currentTrip,
          occupiedSeats: currentTrip.occupiedSeats - 1,
        };
        result = { ride: rideResult() };
        break;
      case "CancelRide":
        cancelCalls++;
        currentTrip = { ...currentTrip, status: "RIDE_STATUS_CANCELLED" };
        result = { ride: rideResult() };
        break;
      default:
        throw new Error(`Unexpected RPC: ${method}`);
    }
    await route.fulfill({
      status,
      contentType: "application/json",
      body: JSON.stringify(result),
    });
  });
  return {
    joinCalls: () => joinCalls,
    cancelCalls: () => cancelCalls,
    created,
    updated,
  };
}

export async function signInAsFixture(page: Page) {
  await page.goto("/");
  await setFixtureSession(page);
  await page.reload();
}

export async function setFixtureSession(page: Page) {
  await page.evaluate(
    ({ id }) => {
      localStorage.setItem(
        "sb-localhost-auth-token",
        JSON.stringify({
          access_token: "fixture-token",
          refresh_token: "fixture-refresh",
          token_type: "bearer",
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          expires_in: 3600,
          user: {
            id,
            aud: "authenticated",
            role: "authenticated",
            email: "viewer@rice.edu",
            app_metadata: {},
            user_metadata: {},
            created_at: "2026-09-25T00:00:00Z",
          },
        }),
      );
    },
    { id: viewerID },
  );
}

export async function chooseLocation(
  page: Page,
  field: "From" | "To",
  name: string,
) {
  await page.getByRole("combobox", { name: field, exact: true }).click();
  await page.getByRole("option", { name, exact: true }).click();
}
