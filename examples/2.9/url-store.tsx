// file: examples/2.9/url-store.tsx
import { cleanup } from "./dom.ts";
import { act, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";

// The URL as an external store: the browser owns the value; we add notifications.
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  addEventListener("popstate", listener); // Back and Forward
  return () => {
    listeners.delete(listener);
    removeEventListener("popstate", listener);
  };
}
function setSearchParam(name: string, value: string, notify = true) {
  const params = new URLSearchParams(location.search);
  params.set(name, value);
  history.pushState(null, "", `?${params.toString()}`);
  // pushState fires no event, so the store must tell its own listeners.
  if (notify) for (const listener of listeners) listener();
}
function useSearchParam(name: string): string {
  const read = () => new URLSearchParams(location.search).get(name) ?? ""; // a string
  return useSyncExternalStore(subscribe, read);
}

function Search() {
  return <p>showing q={useSearchParam("q")}</p>;
}

history.replaceState(null, "", "/orders?q=ada");
const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
function report(label: string) {
  const url = location.search.padEnd(7);
  console.log(`${label.padEnd(20)} ${url} ${container.textContent}`);
}
await act(() => root.render(<Search />));
report("opened");
await act(() => setSearchParam("q", "bob"));
report("set q=bob");
await act(async () => {
  const popped = new Promise((resolve) => {
    addEventListener("popstate", resolve, { once: true });
  });
  history.back();
  await popped;
});
report("Back");
await act(() => setSearchParam("q", "cy", false)); // bare pushState, no notify
report("pushState, no notify");
await act(() => root.unmount());
await cleanup();
