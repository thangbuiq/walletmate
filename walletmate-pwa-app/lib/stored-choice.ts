"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * A small remembered choice (e.g. entry mode, view mode) kept in localStorage.
 * The server render always uses the fallback, so hydration never mismatches.
 */
export function createStoredChoice<T extends string>(
  key: string,
  allowed: readonly T[],
  fallback: T,
) {
  const listeners = new Set<() => void>();

  const read = (): T => {
    try {
      const value = localStorage.getItem(key);
      return allowed.includes(value as T) ? (value as T) : fallback;
    } catch {
      return fallback;
    }
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => {
      if (event.key === key) listener();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  };

  return function useStoredChoice(): [T, (value: T) => void] {
    const value = useSyncExternalStore(subscribe, read, () => fallback);
    const setValue = useCallback((next: T) => {
      try {
        localStorage.setItem(key, next);
      } catch {
        // Private mode or full storage: keep working for this session only.
      }
      listeners.forEach((listener) => listener());
    }, []);
    return [value, setValue];
  };
}
