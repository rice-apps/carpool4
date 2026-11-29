import type { ReactNode } from "react";

import type { Metadata } from "next";

import { RequireProfile } from "@/components/RouteGate";

export const metadata: Metadata = { title: "Your profile" };

export default function ProfileLayout({ children }: { children: ReactNode }) {
  return <RequireProfile>{children}</RequireProfile>;
}
