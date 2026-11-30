import type { ReactNode } from "react";

import { RequireProfile } from "@/components/RouteGate";

/** Everything under here needs a signed-in caller with a finished profile. */
export default function PrivateLayout({ children }: { children: ReactNode }) {
  return <RequireProfile>{children}</RequireProfile>;
}
