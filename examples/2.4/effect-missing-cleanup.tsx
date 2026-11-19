// file: examples/2.4/effect-missing-cleanup.tsx
import { cleanup } from "./dom.ts";
import { act, StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";

const runs = { LeakyLayout: 0, FixedLayout: 0 }; // demo only: listener calls

// Broken: the effect adds a listener and never removes it.
function LeakyLayout() {
  useEffect(() => {
    window.addEventListener("resize", () => {
      runs.LeakyLayout += 1;
    });
  }, []);
  return null;
}

// Fixed: the listener is tied to an AbortSignal, and cleanup aborts it.
function FixedLayout() {
  useEffect(() => {
    const controller = new AbortController();
    window.addEventListener("resize", () => {
      runs.FixedLayout += 1;
    }, { signal: controller.signal });
    return () => controller.abort();
  }, []);
  return null;
}

function resize(name: keyof typeof runs): number {
  runs[name] = 0;
  window.dispatchEvent(new Event("resize"));
  return runs[name];
}

const layouts = [["LeakyLayout", LeakyLayout], ["FixedLayout", FixedLayout]] as const;
for (const [name, Layout] of layouts) {
  const root = createRoot(document.createElement("div"));
  await act(() => root.render(<StrictMode><Layout /></StrictMode>));
  const mounted = resize(name);
  await act(() => root.unmount());
  const unmounted = resize(name);
  console.log(`${name}: listeners ${mounted} mounted, ${unmounted} unmounted`);
}
await cleanup();
