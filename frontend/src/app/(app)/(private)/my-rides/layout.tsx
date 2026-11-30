import type { ReactNode } from "react";

import type { Metadata } from "next";

export const metadata: Metadata = { title: "My rides" };

export default function MyRidesLayout({ children }: { children: ReactNode }) {
  return children;
}
