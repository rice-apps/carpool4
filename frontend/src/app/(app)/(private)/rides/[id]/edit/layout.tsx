import type { ReactNode } from "react";

import type { Metadata } from "next";

export const metadata: Metadata = { title: "Edit your ride" };

/* The page is a client component, so its title has to live out here. */
export default function EditRideLayout({ children }: { children: ReactNode }) {
  return children;
}
