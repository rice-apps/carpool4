import type { Metadata } from "next";

import { RideForm } from "@/components/ride/RideForm";

export const metadata: Metadata = { title: "Post a ride" };

export default async function NewRidePage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  const { from } = await searchParams;
  return <RideForm fromSearch={from === "search"} />;
}
