import type { Metadata } from "next";

import { RideForm } from "@/components/ride/RideForm";

export const metadata: Metadata = { title: "Post a ride" };

export default function NewRidePage() {
  return <RideForm />;
}
