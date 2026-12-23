"use client";

import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** A boolean persisted in localStorage, safe for server rendering (server value = fallback). */
export function usePersistentFlag(key: string, fallback = false): [boolean, (value: boolean) => void] {
  const raw = useSyncExternalStore(subscribe, () => read(key), () => null);
  const value = raw === null ? fallback : raw === "true";

  const setValue = useCallback(
    (next: boolean) => {
      try {
        window.localStorage.setItem(key, String(next));
      } catch {
        /* storage unavailable */
      }
      listeners.forEach((l) => l());
    },
    [key]
  );

  return [value, setValue];
}
