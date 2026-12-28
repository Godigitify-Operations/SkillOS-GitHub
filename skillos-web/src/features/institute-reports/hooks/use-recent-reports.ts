"use client";

import { useCallback, useSyncExternalStore } from "react";
import { safeSessionStorage } from "@/lib/safe-storage";

/**
 * The reports this browser opened most recently, newest first — the hub's "Recently viewed" rail.
 *
 * Kept in `localStorage` rather than on the server: it is a convenience for one person on one
 * device, and losing it costs nothing. `useSyncExternalStore` reads it, so the server render (which
 * has no storage) shows an empty rail and the browser fills it in without a hydration mismatch.
 */

const STORAGE_KEY = "skillos.institute-reports.recent";
const MAX_RECENT = 4;
const EMPTY: readonly string[] = [];

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedIds: readonly string[] = EMPTY;

function read(): readonly string[] {
  const raw = safeSessionStorage.getItem(STORAGE_KEY);
  // Same string → same array, or useSyncExternalStore re-renders forever.
  if (raw === cachedRaw) return cachedIds;
  cachedRaw = raw;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    cachedIds = Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : EMPTY;
  } catch {
    cachedIds = EMPTY;
  }
  return cachedIds;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useRecentReports() {
  const ids = useSyncExternalStore(subscribe, read, () => EMPTY);

  const remember = useCallback((reportId: string) => {
    const next = [reportId, ...read().filter((id) => id !== reportId)].slice(0, MAX_RECENT);
    safeSessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    listeners.forEach((listener) => listener());
  }, []);

  return { recentIds: ids, remember };
}
