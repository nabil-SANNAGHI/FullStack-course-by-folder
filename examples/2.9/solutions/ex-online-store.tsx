// file: examples/2.9/solutions/ex-online-store.tsx
import { cleanup } from "../dom.ts";
import { act, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";

// The browser owns the value; the store only subscribes to its two events.
function subscribe(listener: () => void) {
  addEventListener("online", listener);
  addEventListener("offline", listener);
  return () => {
    removeEventListener("online", listener);
    removeEventListener("offline", listener);
  };
}
const getSnapshot = () => navigator.onLine; // a boolean: Object.is-stable

function useOnline(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot);
}

function Banner() {
  return <p>{useOnline() ? "online" : "offline"}</p>;
}
function SaveButton() {
  return <button disabled={!useOnline()}>Save</button>;
}

// Demo only: the test DOM has no network, so a flag stands in for the browser's state.
let connected = true;
Object.defineProperty(navigator, "onLine", { get: () => connected, configurable: true });
function goOnline(value: boolean) {
  connected = value;
  dispatchEvent(new Event(value ? "online" : "offline"));
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
function report(label: string) {
  const button = container.querySelector("button");
  console.log(`${label.padEnd(8)} banner ${container.querySelector("p")?.textContent}, ` +
    `save disabled ${button?.disabled}`);
}
await act(() =>
  root.render(
    <>
      <Banner />
      <SaveButton />
    </>,
  ),
); // no <StrictMode>
report("mount");
await act(() => goOnline(false));
report("offline");
await act(() => goOnline(true));
report("online");
await act(() => root.unmount());
await cleanup();
