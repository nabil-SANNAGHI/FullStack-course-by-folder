// file: examples/2.9/solutions/ex-selector-equality.tsx
import { cleanup } from "../dom.ts";
import { act, useRef, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { createExternalStore, type ExternalStore } from "../external-store.ts";

// Keeps returning the previous selection while isEqual says nothing changed, so a
// selector that builds a new object still gives React an Object.is-stable snapshot.
function useStoreSelector<T, S>(
  store: ExternalStore<T>,
  selector: (state: T) => S,
  isEqual: (a: S, b: S) => boolean = Object.is,
): S {
  const cache = useRef<{ value: S } | null>(null); // the last snapshot returned
  const getSnapshot = () => {
    const next = selector(store.getState());
    if (cache.current !== null && isEqual(cache.current.value, next)) {
      return cache.current.value;
    }
    cache.current = { value: next };
    return next;
  };
  return useSyncExternalStore(store.subscribe, getSnapshot);
}

function shallowEqual<S>(a: S, b: S): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) {
    return false;
  }
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  return keysA.length === keysB.length && keysA.every((key) =>
    Object.is((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]));
}

type OrderUi = { count: number; note: string; other: number };
const store = createExternalStore<OrderUi>({ count: 1, note: "gift", other: 0 });

let renders = 0; // demo only
function Summary() {
  renders += 1;
  const { count, note } = useStoreSelector(
    store,
    (s) => ({ count: s.count, note: s.note }), // a new object on every call
    shallowEqual,
  );
  return <p>{`${count} ${note}`}</p>;
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<Summary />)); // no <StrictMode>
console.log(`mount:         renders ${renders}, screen "${container.textContent}"`);
await act(() => store.setState({ ...store.getState(), other: 1 }));
console.log(`other changed: renders ${renders}, screen "${container.textContent}"`);
await act(() => store.setState({ ...store.getState(), count: 2 }));
console.log(`count changed: renders ${renders}, screen "${container.textContent}"`);
await act(() => root.unmount());
await cleanup();
