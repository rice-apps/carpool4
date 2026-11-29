import {
  OPENGRAPH_SIZE,
  opengraphImage,
  rideCard,
  taglineCard,
} from "@/lib/opengraph";
import { loadRideCard } from "@/lib/ridePreview";

export const alt = "A ride on Rice Carpool";
export const size = OPENGRAPH_SIZE;
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const card = await loadRideCard(id);

  return opengraphImage(
    card ? rideCard(card.from, card.to, card.when) : taglineCard(),
  );
}
