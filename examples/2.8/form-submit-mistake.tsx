// file: examples/2.8/form-submit-mistake.tsx
import { cleanup, sleep } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";

let runs = 0;
function search(formData: FormData) {
  runs += 1;
  console.log(`action: q = ${String(formData.get("q"))}`);
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(
  <form action={search}>
    <input name="q" defaultValue="lamp" />
    <button>Find</button>
  </form>,
));
const form = container.querySelector("form");
const button = container.querySelector("button");
if (form === null || button === null) throw new Error("form not rendered");
console.log(`action attribute: ${form.getAttribute("action")}`);

// Broken: a keyboard shortcut calls submit(), which skips the submit event.
await act(async () => {
  form.submit();
  await sleep(50);
});
console.log(`after form.submit(): action runs = ${runs}`);

// Fixed: requestSubmit() fires the submit event, as a click on the button would.
await act(() => form.requestSubmit(button));
console.log(`after form.requestSubmit(): action runs = ${runs}`);

await act(() => root.unmount());
await cleanup();
