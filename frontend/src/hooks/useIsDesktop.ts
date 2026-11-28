"use client";

import { useEffect, useState } from "react";

/**
 * True only on a wide screen driven by a mouse. Touch devices keep the native
 * controls at any width, because an OS picker beats anything we can build with
 * a thumb; a pointer deserves our own components instead.
 *
 * Starts false so the server and the first client render agree, then settles
 * after mount.
 */
export function useIsDesktop(
  query = "(min-width: 40rem) and (pointer: fine)",
): boolean {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setIsDesktop(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);

  return isDesktop;
}
