"use client";

import { useSyncExternalStore } from "react";

import { returnToKey, safeReturnTo } from "@/lib/returnTo";

/*
 * Storage is client-only, and both obvious reads are wrong: a useState
 * initializer runs during prerender and hydration keeps its fallback, so the
 * hand-off never fires; an effect plus setState cascades a render.
 */

/** undefined until the client has looked; null once it has and found nothing. */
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
const serverSnapshot = () => undefined;

/** The destination, null if there is none, undefined before the client looks. */
export function usePendingReturn(): string | null | undefined {
  return useSyncExternalStore(subscribe, read, serverSnapshot);
}
