// file: examples/2.11/clinic-live-region.tsx
// "Saved" confirmations. MDN: establish a live region before changing its text.
import { cleanup } from "./dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

function Broken({ saved }: { saved: boolean }) {
  return saved ? <p role="status">Address saved.</p> : null; // region and text together
}

function Fixed({ saved }: { saved: boolean }) {
  return <p role="status">{saved ? "Address saved." : ""}</p>; // region always there
}

function AddressForm({ Status }: { Status: typeof Broken }) {
  const [saved, setSaved] = useState(false);
  return (
    <form aria-label="Address" onSubmit={(e) => (e.preventDefault(), setSaved(true))}>
      <button type="submit">Save</button>
      <Status saved={saved} />
    </form>
  );
}

// What changed in each role="status" element during one update.
function liveChanges(container: Element, before: Map<Element, string>): string {
  const after = [...container.querySelectorAll('[role="status"]')];
  return after.map((el) => {
    const text = `"${el.textContent}"`;
    if (!before.has(el)) return `region inserted with ${text} (may not be announced)`;
    return before.get(el) === el.textContent ? `unchanged ${text}`
      : `existing region changed to ${text}`;
  }).join(", ") || "no region";
}

for (const Status of [Broken, Fixed]) {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<AddressForm Status={Status} />));
  const snapshot = () => new Map([...container.querySelectorAll('[role="status"]')]
    .map((el) => [el, el.textContent] as const));
  const before = snapshot();
  const initial = [...before.values()].map((text) => `status "${text}"`).join(", ");
  console.log(`${Status.name.padEnd(6)} first render: ${initial || "no region"}`);
  await act(() => container.querySelector("button")?.click());
  console.log(`${Status.name.padEnd(6)} after Save:   ${liveChanges(container, before)}`);
  await act(() => root.unmount());
  container.remove();
}
await cleanup();
