// file: examples/2.11/primitives.tsx
// The Button primitive inside Section 2.11.5's ConfirmDialog: roles, names, classes,
// the ref passed as a prop, and focus, read with the chapter's helpers.
import { cleanup } from "./dom.ts";
import { act, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { accessibilityTree, describe, getByRole, nameOf } from "./a11y.ts";
import { Button } from "./Button.tsx";
import { ConfirmDialog } from "./confirm-dialog.tsx";

function ClearCart() {
  const [open, setOpen] = useState(false);
  const keepRef = useRef<HTMLButtonElement>(null); // reaches the DOM node: ref is a prop
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>Clear cart</Button>
      <ConfirmDialog
        open={open}
        title="Clear the cart?"
        onClose={() => setOpen(false)}
        initialFocusRef={keepRef}
      >
        <Button ref={keepRef} onClick={() => setOpen(false)}>Keep items</Button>
        <Button variant="danger" onClick={() => setOpen(false)}>Yes, clear cart</Button>
      </ConfirmDialog>
    </>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<ClearCart />));
const opener = getByRole(container, "button", { name: "Clear cart" }) as HTMLElement;
console.log(`opener: class="${opener.className}" type="${opener.getAttribute("type")}"`);

opener.focus(); // a keyboard user is on the button
await act(() => opener.click());
const dialog = getByRole(container, "dialog");
console.log(`${describe(dialog)}\n${accessibilityTree(dialog)}`);
console.log("focused:", nameOf(document.activeElement!));

const keep = getByRole(container, "button", { name: "Keep items" }) as HTMLElement;
await act(() => keep.click());
console.log("after Keep items, focused:", document.activeElement === opener);
await act(() => root.unmount());
await cleanup();
