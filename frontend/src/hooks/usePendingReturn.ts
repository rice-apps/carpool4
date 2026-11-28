"use client";

import { useSyncExternalStore } from "react";
import { returnToKey, safeReturnTo } from "@/lib/returnTo";

/*
 * Signing in from a deep link parks the destination in sessionStorage, because
 * Supabase is handed the bare origin as its redirect and brings everyone back
 * to "/". Reading that key is the hand-off.
 *
 * Storage is client-only, so there are two wrong ways to read it that both look
 * right. A useState initializer runs during prerender with no window, returns
 * the fallback, and hydration keeps it — the hand-off silently never fires. An
 * effect plus setState works but cascades a render, and the linter is right to
 * say so. useSyncExternalStore is the primitive built for this: a server
 * snapshot that admits it does not know, a client snapshot that does.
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
