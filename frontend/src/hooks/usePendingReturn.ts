"use client";

import { useSyncExternalStore } from "react";

import { returnToKey, safeReturnTo } from "@/lib/returnTo";

/*
 * Storage is client-only, and both obvious reads are wrong: a useState
 * initializer runs during prerender and hydration keeps its fallback, so the
 * hand-off never fires; an effect plus setState cascades a render.
 */

/** undefined until this page load has looked; null once it has found nothing. */
let snapshot: string | null | undefined;

function read(): string | null {
  if (snapshot === undefined) {
    try {
      const stored = safeReturnTo(sessionStorage.getItem(returnToKey));
      snapshot = stored === "/" ? null : stored;
    } catch {
      /* Private mode: nothing was ever stored. */
      snapshot = null;
    }
  }
  return snapshot;
}

/*
 * Memoised on purpose. The destination is consumed — the key is deleted on the
 * way out — and a snapshot that re-read storage would flip to null mid-redirect
 * and tear. A full page load is what starts every OAuth return, so the module
 * state is fresh exactly when it needs to be.
 */
const subscribe = () => () => {};

/*
 * The server cannot see storage, so it answers "nowhere to go" and renders the
 * board. Claiming "not sure yet" instead would hold back the whole page for
 * every visitor to spare one arriving from Google a glimpse of it.
 */
const serverSnapshot = () => null;

/** Where this page load should hand off to, or null if nowhere. */
export function usePendingReturn(): string | null {
  return useSyncExternalStore(subscribe, read, serverSnapshot);
}
