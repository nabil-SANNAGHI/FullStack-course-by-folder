// file: examples/2.11/clear-cart-dialog.tsx
import { cleanup } from "./dom.ts";
import { act, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { accessibilityTree, describe, getByRole, isExposed } from "./a11y.ts";
import { ConfirmDialog } from "./confirm-dialog.tsx";

function Cart({ focusHeading }: { focusHeading: boolean }) {
  const [lines, setLines] = useState(["Mug", "Lamp", "Widget"]);
  const [confirming, setConfirming] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const keep = useRef<HTMLButtonElement>(null); // least destructive action (APG)

  function clear() {
    // Commit now: the list, the opener and the dialog's effect, then move focus.
    flushSync(() => {
      setLines([]);
      setConfirming(false);
    });
    if (focusHeading) heading.current?.focus(); // the opener is gone: pick a target
  }

  return (
    <section aria-labelledby="cart-title">
      <h2 id="cart-title" tabIndex={-1} ref={heading}>Cart</h2>
      <p>{lines.length} items</p>
      {lines.length > 0 && (
        <button type="button" onClick={() => setConfirming(true)}>Clear cart</button>
      )}
      <ConfirmDialog open={confirming} title="Clear the cart?" initialFocusRef={keep}
        onClose={() => setConfirming(false)}>
        <p>This removes {lines.length} items. You cannot undo it.</p>
        <button type="button" ref={keep} onClick={() => setConfirming(false)}>
          Keep items
        </button>
        <button type="button" onClick={clear}>Yes, clear cart</button>
      </ConfirmDialog>
    </section>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
function focused(): string {
  const el = document.activeElement!;
  if (el === document.body) return "body";
  return `${describe(el)}${isExposed(el) ? "" : " (hidden)"}`;
}
// A keyboard user focuses a button, then activates it.
async function press(name: string) {
  const button = getByRole(container, "button", { name }) as HTMLElement;
  button.focus();
  await act(async () => button.click());
}

for (const focusHeading of [true, false]) {
  console.log(`focusHeading ${focusHeading}`);
  const cart = <Cart key={String(focusHeading)} focusHeading={focusHeading} />;
  await act(() => root.render(cart));
  await press("Clear cart");
  if (focusHeading) console.log(accessibilityTree(container));
  // Stand-in for Escape: happy-dom has no Escape handling, so close it from code.
  await act(async () => container.querySelector("dialog")!.close());
  console.log(`  after "Escape": focus on ${focused()}`);
  await press("Clear cart");
  await press("Yes, clear cart");
  console.log(`  after confirming: focus on ${focused()}`);
}
await act(() => root.unmount());
await cleanup();
