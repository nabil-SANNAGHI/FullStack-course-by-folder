// file: examples/2.9/external-store.ts
import { useSyncExternalStore } from "react";

export type Listener = () => void;
export type ExternalStore<T> = {
  getState: () => T;
  setState: (next: T) => void;
  subscribe: (listener: Listener) => () => void;
};

// State outside React: read it, change it, and tell every listener it changed.
export function createExternalStore<T>(initial: T): ExternalStore<T> {
  let state = initial;
  const listeners = new Set<Listener>();
  return {
    getState: () => state,
    setState(next) {
      if (Object.is(next, state)) return; // unchanged: nobody is notified
      state = next; // replace, never mutate: old snapshots stay valid
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

// Re-renders the caller only when selector(state) changes by Object.is.
export function useStoreSelector<T, S>(
  store: ExternalStore<T>,
  selector: (state: T) => S,
): S {
  return useSyncExternalStore(store.subscribe, () => selector(store.getState()));
}
