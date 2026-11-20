// file: examples/2.4/use-online-status.tsx
import { cleanup } from "./dom.ts";
import { act, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

let subscriptions = 0; // demo only

// The effect from Section 2.4.2, moved into a function whose name starts with `use`.
function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    subscriptions += 1;
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      subscriptions -= 1;
    };
  }, []);
  return online;
}

function HeaderStatus() {
  const online = useOnlineStatus();
  return <p>{online ? "Online" : "Offline"}</p>;
}

function CheckoutButton() {
  const online = useOnlineStatus();
  return <button disabled={!online}>{online ? "Place order" : "Reconnecting..."}</button>;
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<><HeaderStatus /><CheckoutButton /></>)); // no <StrictMode>
const show = () => [...container.children].map((node) => node.textContent).join(" | ");
console.log(`mounted: ${show()} (subscriptions: ${subscriptions})`);
await act(() => window.dispatchEvent(new Event("offline")));
console.log(`offline: ${show()}`);
await act(() => window.dispatchEvent(new Event("online")));
console.log(`online:  ${show()}`);
await act(() => root.unmount());
console.log(`unmounted (subscriptions: ${subscriptions})`);
await cleanup();
