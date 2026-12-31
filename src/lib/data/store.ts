"use client";
// A tiny browser-only store backed by localStorage.
// On GitHub Pages there is no server, so progress, notes, access and the demo
// sign-in are saved in the visitor's own browser. Later these same functions
// will call the real backend (Neon) instead — the pages won't need to change.
import { useSyncExternalStore } from "react";

const PREFIX = "nlcglr:";
const listeners = new Set<() => void>();
const cache = new Map<string, unknown>();

function emit() {
  listeners.forEach((l) => l());
}

export function readKey<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  if (cache.has(key)) return cache.get(key) as T;
  let value = fallback;
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (raw) value = JSON.parse(raw) as T;
  } catch {
    // storage unavailable (private mode etc.) — fall back to memory only
  }
  cache.set(key, value);
  return value;
}

export function writeKey<T>(key: string, value: T, opts: { persist?: boolean } = {}) {
  cache.set(key, value);
  if (opts.persist !== false) {
    try {
      window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      // ignore; the in-memory cache still works for this visit
    }
  }
  emit();
}

/** Removes every saved key that starts with `start` (e.g. "live:"). */
export function clearKeys(start: string) {
  [...cache.keys()].filter((k) => k.startsWith(start)).forEach((k) => cache.delete(k));
  try {
    Object.keys(window.localStorage)
      .filter((k) => k.startsWith(PREFIX + start))
      .forEach((k) => window.localStorage.removeItem(k));
  } catch {}
  emit();
}

export function clearAll() {
  cache.clear();
  try {
    Object.keys(window.localStorage)
      .filter((k) => k.startsWith(PREFIX))
      .forEach((k) => window.localStorage.removeItem(k));
  } catch {}
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = () => {
    cache.clear();
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** React hook: read a stored value and re-render when it changes. */
export function useStored<T>(key: string, fallback: T): T {
  return useSyncExternalStore(
    subscribe,
    () => readKey(key, fallback),
    () => fallback,
  );
}

/** True once the page is running in the browser (avoids flashes before localStorage is read). */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
