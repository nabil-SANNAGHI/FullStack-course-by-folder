// file: examples/2.3/controlled-sku.tsx
import { cleanup, type } from "./dom.ts";
import { act, useState } from "react";
import type { FormEvent } from "react";
import { createRoot } from "react-dom/client";

const SKU_PATTERN = /^[A-Z]{3}-\d{3}$/;
let renders = 0; // demo only: counts renders

function StockForm({ onSave }: { onSave: (sku: string, note: string) => void }) {
  // Controlled: React state is the source of truth for the SKU field.
  const [sku, setSku] = useState("");
  renders += 1;
  const valid = SKU_PATTERN.test(sku); // derived from state on every render
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Uncontrolled: the DOM kept the note; read it only now, when it is needed.
    const note = new FormData(event.currentTarget).get("note");
    onSave(sku, typeof note === "string" ? note : "");
  }
  return (
    <form onSubmit={handleSubmit}>
      <input
        name="sku"
        value={sku}
        onChange={(e) => setSku(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""))}
      />
      <span>{valid ? "valid" : "invalid"}</span>
      <input name="note" defaultValue="Gift wrap" />
      <button type="submit" disabled={!valid}>
        Save
      </button>
    </form>
  );
}

// The form must be in the document: a detached form is never submitted.
const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
const onSave = (sku: string, note: string) => console.log(`saved: ${sku} / ${note}`);
await act(() => root.render(<StockForm onSave={onSave} />)); // no <StrictMode>
const [skuInput, noteInput] = container.querySelectorAll("input");
if (skuInput === undefined || noteInput === undefined) throw new Error("no inputs");

// Types one character at a time, as a person would.
async function typeKeys(input: HTMLInputElement, text: string) {
  for (let i = 1; i <= text.length; i += 1) {
    await act(() => type(input, input.value + text.slice(i - 1, i)));
  }
}
function show(step: string) {
  const status = container.querySelector("span")?.textContent;
  console.log(
    `${step.padEnd(24)} sku="${skuInput?.value}" ${status}, note="${noteInput?.value}",` +
      ` renders: ${renders}`,
  );
}

show("mount");
await typeKeys(skuInput, "acm 12!");
show('type "acm 12!"');
await act(() => type(skuInput, ""));
await typeKeys(skuInput, "acm-123");
show('clear, type "acm-123"');
await typeKeys(noteInput, ", fragile");
show('note: type ", fragile"');
await act(() => container.querySelector("button")?.click());
await act(() => root.unmount());
await cleanup();
