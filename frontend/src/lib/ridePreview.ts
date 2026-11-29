import { createClient } from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-web";

import { RideService } from "@/gen/carpool/v1/ride_pb";

import { rideCardText } from "@/lib/ride";

const transport = createConnectTransport({
  baseUrl: process.env.BACKEND_URL || "http://localhost:8080",
});

export async function loadRideCard(id: string) {
  try {
    const { ride } = await createClient(RideService, transport).getRide({ id });
    return ride ? rideCardText(ride) : null;
  } catch {
    return null;
  }
}
