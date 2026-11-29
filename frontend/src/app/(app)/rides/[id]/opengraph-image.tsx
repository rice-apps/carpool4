import { ImageResponse } from "next/og";

import { OG_SIZE, ogFonts, ogRideCard, ogTaglineCard } from "@/lib/og";
import { rideCardText } from "@/lib/ride";
import { previewRide } from "@/lib/ridePreview";

export const alt = "A ride on Rice Carpool";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ride = await previewRide(id);
  const card = ride && rideCardText(ride);

  return new ImageResponse(
    card ? ogRideCard(card.from, card.to, card.when) : ogTaglineCard(),
    { ...OG_SIZE, fonts: ogFonts },
  );
}
