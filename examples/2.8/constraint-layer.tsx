// file: examples/2.8/constraint-layer.tsx
// HTML constraint attributes run before the action (happy-dom 21.0.4 enforces them).
import { cleanup } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";

let actionRuns = 0;
const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(
  <form action={() => void actionRuns++}>
    <label>
      E-mail <input name="email" type="email" required />
    </label>
    <button>Place order</button>
  </form>,
));
const form = container.querySelector("form");
const input = container.querySelector("input");
const button = container.querySelector("button");
if (form === null || input === null || button === null) throw new Error("not rendered");

for (const typed of ["", "ada@", "ada@example.com"]) {
  input.value = typed;
  const valid = form.checkValidity(); // before the action resets the field
  await act(() => form.requestSubmit(button));
  console.log(`"${typed}": valid ${valid}, action runs ${actionRuns}`);
}
await act(() => root.unmount());
await cleanup();
