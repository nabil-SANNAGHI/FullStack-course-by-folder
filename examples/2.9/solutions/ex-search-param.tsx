// file: examples/2.9/solutions/ex-search-param.tsx
import { cleanup } from "../dom.ts";
import { act, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";

const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  addEventListener("popstate", listener); // Back and Forward
  return () => {
    listeners.delete(listener);
    removeEventListener("popstate", listener);
  };
}

// push: a new history entry (a deliberate step); replace: the same entry (typing).
export function setSearchParam(name: string, value: string, replace = false): void {
  const params = new URLSearchParams(location.search);
  params.set(name, value);
  const url = `${location.pathname}?${params.toString()}`;
  if (replace) history.replaceState(null, "", url);
  else history.pushState(null, "", url);
  for (const listener of listeners) listener(); // neither call fires popstate
}

export function useSearchParam(name: string, fallback: string): string {
  // A string or null from the URL: a primitive, so the snapshot is stable.
  const read = () => new URLSearchParams(location.search).get(name) ?? fallback;
  return useSyncExternalStore(subscribe, read);
}

function Filter() {
  const status = useSearchParam("status", "all");
  const q = useSearchParam("q", "-");
  return (
    <p>
      {status} {q}
    </p>
  );
}

history.replaceState(null, "", "/orders");
const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
function report(label: string) {
  console.log(`${label.padEnd(18)} "${container.textContent}" ` +
    `${(location.search || "(none)").padEnd(18)} length ${history.length}`);
}
await act(() => root.render(<Filter />)); // no <StrictMode>
report("opened");
await act(() => setSearchParam("status", "open"));
report("push status=open");
await act(() => setSearchParam("q", "a", true));
await act(() => setSearchParam("q", "ad", true));
report("replace q=a, q=ad");
await act(async () => {
  const popped = new Promise((resolve) => {
    addEventListener("popstate", resolve, { once: true });
  });
  history.back();
  await popped;
});
report("Back");
await act(() => root.unmount());
await cleanup();
