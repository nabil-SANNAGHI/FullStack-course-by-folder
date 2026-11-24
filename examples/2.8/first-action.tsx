// file: examples/2.8/first-action.tsx
import { cleanup } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";

function search(formData: FormData) {
  console.log(`action: q = ${String(formData.get("q"))}`);
}

function SearchForm() {
  return (
    <form
      action={search}
      onSubmit={(e) => console.log(`onSubmit: submitter = ${e.submitter?.textContent}`)}
      onReset={() => console.log("onReset")}
    >
      <label>
        Search <input name="q" defaultValue="" />
      </label>
      <button>Find</button>
    </form>
  );
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<SearchForm />));
const form = container.querySelector("form");
const input = container.querySelector("input");
if (form === null || input === null) throw new Error("form not rendered");

input.value = "lamp"; // uncontrolled: the DOM holds the value, React keeps no state
console.log(`before: field = "${input.value}"`);
await act(() => form.requestSubmit(container.querySelector("button")));
console.log(`after: field = "${input.value}"`);

await act(() => root.unmount());
await cleanup();
