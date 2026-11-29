import type { ReactNode } from "react";

import type { Metadata } from "next";

import { rideCardText } from "@/lib/ride";
import { previewRide } from "@/lib/ridePreview";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const ride = await previewRide(id);
  const card = ride && rideCardText(ride);
  if (!card) return { title: "Ride" };

  const title = `${card.from} to ${card.to}`;
  const description = `Leaving ${card.when}.`;
  return {
    title,
    description,
    openGraph: { title, description, url: `/rides/${id}` },
    twitter: { title, description },
  };
}

export default function RideLayout({ children }: { children: ReactNode }) {
  return children;
}
