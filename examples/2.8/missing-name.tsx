// file: examples/2.8/missing-name.tsx
import { cleanup } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";

function saveNote(formData: FormData) {
  console.log(`entries: ${JSON.stringify([...formData])}`); // first debugging step
  console.log(`text: ${String(formData.get("text"))}`);
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(
  <form action={saveNote}>
    <input type="hidden" name="orderId" value="A-1001" />
    <label>
      Note <input id="text" defaultValue="" /> {/* broken: id but no name */}
    </label>
    <button>Save note</button>
  </form>,
));
const input = container.querySelector("input#text");
const button = container.querySelector("button");
if (!(input instanceof HTMLInputElement) || button === null) throw new Error("no form");
input.value = "Fragile";
await act(() => button.click());

await act(() => root.unmount());
await cleanup();
