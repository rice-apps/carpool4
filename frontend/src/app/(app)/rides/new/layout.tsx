import type { ReactNode } from "react";

import type { Metadata } from "next";

import { RequireProfile } from "@/components/RouteGate";

export const metadata: Metadata = { title: "Post a ride" };

export default function NewRideLayout({ children }: { children: ReactNode }) {
  return <RequireProfile>{children}</RequireProfile>;
}
