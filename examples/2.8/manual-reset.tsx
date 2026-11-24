// file: examples/2.8/manual-reset.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, startTransition, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { requestFormReset } from "react-dom";

// Submitting by hand: onSubmit decides, then starts the Action itself.
function handleSubmit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  const form = event.currentTarget;
  const formData = new FormData(form);
  if (String(formData.get("q")).trim() === "") return; // conditional submit
  startTransition(async () => {
    requestFormReset(form); // the reset happens when this Action ends
    await sleep(50);
    const field = form.querySelector("input")?.value;
    console.log(`searched ${String(formData.get("q"))}; field during Action: "${field}"`);
  });
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(
  <form onSubmit={handleSubmit}>
    <input name="q" defaultValue="" />
    <button>Find</button>
  </form>,
));
const input = container.querySelector("input");
const button = container.querySelector("button");
if (input === null || button === null) throw new Error("form not rendered");

for (const text of ["  ", "lamp"]) {
  input.value = text;
  await act(async () => {
    button.click();
    await sleep(100);
  });
  console.log(`typed "${text}", field now "${input.value}"`);
}
await act(() => root.unmount());
await cleanup();
