import type { ReactNode } from "react";

import { RequireProfile } from "@/components/RouteGate";

export default function PrivateLayout({ children }: { children: ReactNode }) {
  return <RequireProfile>{children}</RequireProfile>;
}
