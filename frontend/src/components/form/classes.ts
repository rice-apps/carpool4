/**
 * Shared field styling, kept out of the component files so importing it does
 * not drag a React module along — and so the three places that paint a field
 * caption cannot drift apart.
 */

/** A 11px uppercase field caption. The floor is 11px: smaller fails legibility. */
export const CAPTION =
  "text-[11px] font-bold uppercase tracking-[0.09em] text-t3";

/**
 * A real control stretched over our own trigger and made invisible. The native
 * element keeps the platform picker, the keyboard and form semantics; the
 * trigger underneath supplies the look.
 */
export const OVERLAY = "absolute inset-0 cursor-pointer opacity-0";
