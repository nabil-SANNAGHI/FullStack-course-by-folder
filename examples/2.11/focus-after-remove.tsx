// file: examples/2.11/focus-after-remove.tsx
import { cleanup } from "./dom.ts";
import { act, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { describe, getByRole } from "./a11y.ts";

type Props = { manageFocus: boolean };

function CartLines({ manageFocus }: Props) {
  const [lines, setLines] = useState(["Mug", "Lamp", "Widget"]);
  const heading = useRef<HTMLHeadingElement>(null);
  const list = useRef<HTMLUListElement>(null);

  function remove(index: number) {
    const next = lines.filter((_, i) => i !== index);
    if (!manageFocus) return setLines(next);
    flushSync(() => setLines(next)); // commit now, so the DOM shows the new list
    // The row that took the removed row's place, else the new last row, else heading.
    const buttons = list.current?.querySelectorAll("button") ?? [];
    const target = buttons[Math.min(index, buttons.length - 1)] ?? heading.current;
    target?.focus();
  }

  return (
    <section aria-labelledby="cart-heading">
      {/* tabIndex -1: focusable from code, not a Tab stop */}
      <h2 id="cart-heading" tabIndex={-1} ref={heading}>Cart</h2>
      {lines.length === 0 && <p>Your cart is empty.</p>}
      <ul ref={list}>
        {lines.map((line, index) => (
          <li key={line}>
            {line}
            <button type="button" onClick={() => remove(index)}>Remove {line}</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

const focused = () =>
  document.activeElement === document.body ? "body" : describe(document.activeElement!);

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
for (const manageFocus of [true, false]) {
  console.log(`manageFocus ${manageFocus}`);
  const ui = <CartLines key={String(manageFocus)} manageFocus={manageFocus} />;
  await act(() => root.render(ui)); // the key gives each run a fresh cart
  for (const name of ["Remove Lamp", "Remove Widget", "Remove Mug"]) {
    const button = getByRole(container, "button", { name }) as HTMLButtonElement;
    button.focus(); // a keyboard user is on the button; click() alone does not focus
    await act(async () => button.click());
    console.log(`  after "${name}": focus on ${focused()}`);
  }
}
await act(() => root.unmount());
await cleanup();
