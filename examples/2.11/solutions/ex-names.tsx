// file: examples/2.11/solutions/ex-names.tsx
import { cleanup } from "../dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, getByRole } from "../a11y.ts";

function Toolbar() {
  return (
    <div>
      {/* A visible label: everyone sees the name the screen reader announces. */}
      <label>
        Search orders <input type="search" />
      </label>
      {/* Icon only: aria-label names the button; the icon is hidden, not read. */}
      <button type="button" aria-label="Delete order A-1">
        <svg aria-hidden="true" width="16" height="16" />
      </button>
    </div>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<Toolbar />));
console.log(describe(getByRole(container, "button", { name: "Delete order A-1" })));
console.log(describe(getByRole(container, "searchbox", { name: "Search orders" })));
await act(() => root.unmount());
await cleanup();
