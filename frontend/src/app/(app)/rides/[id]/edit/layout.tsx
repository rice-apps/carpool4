import type { ReactNode } from "react";

import type { Metadata } from "next";

import { RequireProfile } from "@/components/RouteGate";

export const metadata: Metadata = { title: "Edit your ride" };

export default function EditRideLayout({ children }: { children: ReactNode }) {
  return <RequireProfile>{children}</RequireProfile>;
}
