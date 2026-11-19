// file: examples/2.4/effect-subscribe.tsx
import { cleanup } from "./dom.ts";
import { act, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

let listenerRuns = 0; // demo only

function OnlineBanner() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    function handleOnline() {
      listenerRuns += 1;
      setOnline(true);
    }
    function handleOffline() {
      listenerRuns += 1;
      setOnline(false);
    }
    window.addEventListener("online", handleOnline); // setup: start syncing
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline); // cleanup: stop syncing
      window.removeEventListener("offline", handleOffline);
    };
  }, []); // reads no props or state, so it subscribes once per mount
  return <p>{online ? "Online" : "Offline: changes will not be saved"}</p>;
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<OnlineBanner />)); // no <StrictMode>
console.log(`mounted:  ${container.textContent}`);
await act(() => window.dispatchEvent(new Event("offline")));
console.log(`offline:  ${container.textContent} (listener runs: ${listenerRuns})`);
await act(() => root.unmount());
window.dispatchEvent(new Event("online"));
console.log(`unmounted, then online: listener runs still ${listenerRuns}`);
await cleanup();
