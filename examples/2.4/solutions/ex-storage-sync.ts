// file: examples/2.4/solutions/ex-storage-sync.ts
// A copy of the lab's useLocalStorageState (Section 2.4.7), not an import from
// acme-orders/, plus one effect that follows writes made by other tabs.
import { useEffect, useState } from "react";

export type Update<T> = T | ((previous: T) => T);
type Guard<T> = (value: unknown) => value is T;

// Stored data is untrusted: it may be missing, from an old version, edited by hand or
// cut short. Anything that does not parse or fails the guard gives `initial`.
function read<T>(key: string, initial: T, isValue: Guard<T>): T {
  try {
    const raw = localStorage.getItem(key); // throws when storage is disabled
    if (raw === null) return initial;
    const parsed: unknown = JSON.parse(raw); // throws a SyntaxError on corrupt JSON
    return isValue(parsed) ? parsed : initial;
  } catch {
    return initial;
  }
}

// Like useState, but the value is kept in localStorage under `key` and follows
// changes other tabs make to that key. Pass a module-level `initial` and `isValue`
// (as the lab does): they are listed below, and a new one each render re-subscribes.
export function useLocalStorageState<T>(
  key: string,
  initial: T,
  isValue: Guard<T>,
): [T, (update: Update<T>) => void] {
  // The key travels with the value, so a value is only ever written under its own key.
  const [state, setState] = useState(() => ({ key, value: read(key, initial, isValue) }));

  if (state.key !== key) {
    // The key changed (another tenant). Storing information from previous renders:
    // React drops this render and renders again at once, with the new key's value.
    setState({ key, value: read(key, initial, isValue) });
  }

  useEffect(() => {
    try {
      localStorage.setItem(state.key, JSON.stringify(state.value));
    } catch {
      // Quota exceeded or storage disabled: the app keeps working, unsaved.
    }
  }, [state.key, state.value]);

  // New: the browser fires "storage" on every other tab's window after a write.
  useEffect(() => {
    const ownKey = state.key;
    function onStorage(event: StorageEvent) {
      if (event.storageArea !== localStorage) return; // sessionStorage: not ours
      if (event.key !== null && event.key !== ownKey) return; // null means clear()
      // Re-read through the same guard: the other tab's data is untrusted too.
      setState({ key: ownKey, value: read(ownKey, initial, isValue) });
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [state.key, initial, isValue]);

  function setValue(update: Update<T>) {
    setState((previous) => {
      const value = update instanceof Function ? update(previous.value) : update;
      // The same value keeps the same state object, so React can skip the render.
      return Object.is(value, previous.value) ? previous : { key: previous.key, value };
    });
  }

  return [state.value, setValue];
}
