"use client";

import { useSyncExternalStore } from "react";

/**
 * The current time, as something a component may actually read.
 *
 * Half the admin console is relative time — "Waiting 4m", "8m ago", "Next call in 28 min" — and the
 * obvious way to render it is `Date.now()` at the top of the card. That is wrong twice over, and the
 * second reason is the one that bites:
 *
 * 1. **It is impure.** `react-hooks/purity` rejects it, and the rule is not being pedantic: a
 *    component that reads the clock while rendering produces a different result every time React
 *    happens to re-render it, including during a render React then throws away.
 * 2. **It is a hydration mismatch.** The clock on the server and the clock in the browser are
 *    different numbers separated by however long the response took, so the server's HTML and the
 *    client's first render disagree — on a card whose text is mostly derived from that number.
 *
 * `useSyncExternalStore` is the sanctioned answer to both, and it is the same shape the topbar's ⌘/
 * Ctrl chip uses for the same reason: an explicit **server snapshot** (`null` — there is no "now" a
 * server may commit to) and a **client snapshot** (the real reading). React hydrates with the first
 * and re-renders with the second, deliberately, rather than through an effect that sets state on
 * mount — which is a cascading render React now warns about.
 *
 * **So this returns `number | null`, and the `null` is not defensive.** A caller must not render a
 * relative time before it has one. Every card on the console already draws a skeleton while its
 * query is pending, so the honest guard is one condition wider: `if (isPending || now === null)`.
 *
 * ## One timer for the whole page
 *
 * The store is module-level and ref-counted, so eight cards subscribing means one interval, and all
 * eight agree on what "now" is to the millisecond. Eight `setInterval`s would drift apart and give
 * two cards different answers about the same instant.
 *
 * The snapshot has to be a **cached** value rather than a fresh `Date.now()` per call — React
 * compares snapshots with `Object.is` to decide whether to re-render, and a getter that returns a
 * new number every time it is asked would re-render forever.
 *
 * ## Thirty seconds
 *
 * The finest unit anything on the console displays is a minute, so a slower tick would let a badge
 * sit a minute stale and a faster one would re-render the page for nothing. Half the display
 * resolution is the usual place to land.
 */

const TICK_MS = 30_000;

/** `null` until the first subscriber starts the clock — which is what the server snapshot returns. */
let current: number | null = null;

const listeners = new Set<() => void>();

let timer: ReturnType<typeof setInterval> | null = null;

function subscribe(listener: () => void) {
  listeners.add(listener);

  if (timer === null) {
    current = Date.now();
    timer = setInterval(() => {
      current = Date.now();
      for (const each of listeners) each();
    }, TICK_MS);
  }

  // React re-reads the snapshot right after subscribing, so the first reading above is picked up
  // without a notification here. The listener is still called to cover the case where a *later*
  // subscriber arrives between ticks and the store was already running.
  listener();

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer !== null) {
      clearInterval(timer);
      timer = null;
      // Deliberately NOT cleared: a remount inside the same page should not flash back through the
      // `null` state, and a stale reading is corrected on the next tick regardless.
    }
  };
}

function getSnapshot(): number | null {
  return current;
}

function getServerSnapshot(): number | null {
  return null;
}

export function useNow(): number | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
