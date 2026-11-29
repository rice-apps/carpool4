import type { ReactNode } from "react";

import type { Metadata } from "next";

import { RequireProfile } from "@/components/RouteGate";

export const metadata: Metadata = { title: "My rides" };

export default function MyRidesLayout({ children }: { children: ReactNode }) {
  return <RequireProfile>{children}</RequireProfile>;
}
