"use client";

import { useSyncExternalStore } from "react";

import { returnToKey, safeReturnTo } from "@/lib/returnTo";

/*
 * Storage is client-only, and both obvious reads are wrong: a useState
 * initializer runs during prerender and hydration keeps its fallback, so the
 * hand-off never fires; an effect plus setState cascades a render.
 */

/**
 * undefined until the client has looked; null once it has and found nothing,
 * or once the hand-off has been taken. "/" is a real destination: it marks a
 * sign-in that started on the board.
 */
let snapshot: string | null | undefined;

const listeners = new Set<() => void>();

function read(): string | null {
  if (snapshot === undefined) {
    try {
      const stored = sessionStorage.getItem(returnToKey);
      snapshot = stored === null ? null : safeReturnTo(stored);
    } catch {
      /* Private mode: nothing was ever stored. */
      snapshot = null;
    }
  }
  return snapshot;
}

/*
 * Memoised on purpose: a snapshot that re-read storage would flip to null
 * mid-redirect and tear. But it must be taken once used — module state outlives
 * the page that read it, and a stale value would send every later visit to the
 * board straight back to the old destination.
 */
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const serverSnapshot = () => null;

export function usePendingReturn(): string | null {
  return useSyncExternalStore(subscribe, read, serverSnapshot);
}

/**
 * Ends the hand-off. Pass `{ rerender: true }` when the caller stays on the
 * page; leave it off when the caller is navigating away, so the page keeps its
 * loading screen instead of flashing its content first.
 */
export function takePendingReturn({ rerender = false } = {}) {
  snapshot = null;
  try {
    sessionStorage.removeItem(returnToKey);
  } catch {
    /* Private mode: nothing to clear. */
  }
  if (rerender) for (const listener of listeners) listener();
}
