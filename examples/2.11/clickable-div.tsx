// file: examples/2.11/clickable-div.tsx
import { cleanup } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, getByRole } from "./a11y.ts";

const add = () => console.log("added");

// Broken: styled to look like a button, so it passes a visual check.
function BrokenCard() {
  return (
    <section aria-label="Widget">
      <h2>Widget</h2>
      <div className="button" onClick={add}>Add to cart</div>
    </section>
  );
}

function FixedCard() {
  return (
    <section aria-label="Widget">
      <h2>Widget</h2>
      <button type="button" onClick={add}>Add Widget to cart</button>
    </section>
  );
}

// Second mistake: ARIA that contradicts the element. The role wins in the tree.
function ConflictingCard() {
  return <button type="button" role="link" onClick={add}>Add Widget to cart</button>;
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
for (const [label, Card] of [
  ["broken", BrokenCard],
  ["fixed", FixedCard],
  ["conflicting", ConflictingCard],
] as const) {
  await act(() => root.render(<Card />));
  try {
    const button = getByRole(container, "button", { name: /add/i });
    const tabIndex = button instanceof HTMLElement ? button.tabIndex : "none";
    console.log(`${label}: found ${describe(button)}, tabIndex ${tabIndex}`);
  } catch (error) {
    console.log(`${label}: ${(error as Error).message}`);
  }
  const div = container.querySelector("div.button");
  if (div instanceof HTMLElement) console.log(`  the div: tabIndex ${div.tabIndex}`);
}
await act(() => root.unmount());
await cleanup();
