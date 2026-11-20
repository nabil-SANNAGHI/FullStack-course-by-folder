// file: examples/2.4/solutions/ex-shortcut-cleanup.tsx
import { cleanup } from "../dom.ts";
import { act, StrictMode, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";

const calls = { Broken: 0, Fixed: 0 }; // demo only: listener calls per "/" press

// Broken: the effect adds a document listener and never removes it.
function Broken() {
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    document.addEventListener("keydown", (event) => {
      if (event.key !== "/") return;
      calls.Broken += 1;
      event.preventDefault(); // keep "/" out of the box
      inputRef.current?.focus();
    });
  }, []);
  return <input ref={inputRef} aria-label="Search orders" />;
}

// Fixed: the cleanup removes exactly the listener the setup added.
function Fixed() {
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "/") return;
      calls.Fixed += 1;
      event.preventDefault();
      inputRef.current?.focus();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);
  return <input ref={inputRef} aria-label="Search orders" />;
}

function pressSlash(name: keyof typeof calls): number {
  calls[name] = 0;
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "/", cancelable: true }));
  return calls[name];
}

for (const [name, Search] of [["Broken", Broken], ["Fixed", Fixed]] as const) {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<StrictMode><Search /></StrictMode>));
  const mounted = pressSlash(name);
  const focused = document.activeElement === container.querySelector("input");
  await act(() => root.unmount());
  const unmounted = pressSlash(name);
  console.log(`${name}: listeners ${mounted} mounted, ${unmounted} unmounted;` +
    ` focused ${focused}`);
  container.remove();
}
await cleanup();
