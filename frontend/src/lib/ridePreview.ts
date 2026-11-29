import { createClient } from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-web";

import type { Ride } from "@/gen/carpool/v1/ride_pb";
import { RideService } from "@/gen/carpool/v1/ride_pb";

/**
 * Deliberately unauthenticated. Link previews are fetched and cached by third
 * parties, so they may only ever see the backend's guest projection, which
 * omits owner, riders and notes and hides cancelled or long-departed rides.
 */
const transport = createConnectTransport({
  baseUrl: process.env.BACKEND_URL || "http://localhost:8080",
});

export async function previewRide(id: string): Promise<Ride | null> {
  try {
    const { ride } = await createClient(RideService, transport).getRide({ id });
    return ride ?? null;
  } catch {
    return null;
  }
}
