// file: examples/2.11/dialog-what-ifs.tsx
import { cleanup } from "./dom.ts";
import { act, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { describe, getByRole } from "./a11y.ts";

// (a) autoFocus instead of a ref: React calls focus() when the button mounts.
function AutoFocusDialog() {
  return (
    <dialog aria-label="Clear the cart?">
      <button type="button" autoFocus>Keep items</button>
    </dialog>
  );
}

// (b) The dialog is opened by the effect, but nothing listens for `close`.
function NoOnClose() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open && !ref.current?.open) ref.current?.showModal();
  }, [open]);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Clear cart</button>
      <output>state open={String(open)}</output>
      <dialog ref={ref} aria-label="Clear the cart?">
        <button type="button">Keep items</button>
      </dialog>
    </>
  );
}

// (c) A div with role="dialog": a name and a role, nothing else.
function DivDialog({ inert }: { inert: boolean }) {
  return (
    <>
      <div inert={inert}>
        <button type="button">Checkout</button>
      </div>
      <div role="dialog" aria-modal="true" aria-label="Clear the cart?">
        <button type="button">Keep items</button>
      </div>
    </>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
const focused = () => describe(document.activeElement!);

await act(() => root.render(<AutoFocusDialog />));
const autoDialog = container.querySelector("dialog")!;
console.log(`(a) dialog open=${autoDialog.open}, focus on ${focused()}, ` +
  `autofocus attribute=${container.querySelector("[autofocus]") !== null}`);

await act(() => root.render(<NoOnClose />));
const dialog = container.querySelector("dialog")!;
const opener = getByRole(container, "button", { name: "Clear cart" }) as HTMLElement;
const state = () => container.querySelector("output")!.textContent;
await act(async () => opener.click());
console.log(`(b) opened:        ${state()}, dialog.open=${dialog.open}`);
await act(async () => dialog.close()); // the user pressed Escape
console.log(`    after Escape:  ${state()}, dialog.open=${dialog.open}`);
await act(async () => opener.click());
console.log(`    second click:  ${state()}, dialog.open=${dialog.open}`);

for (const inert of [false, true]) {
  await act(() => root.render(<DivDialog inert={inert} />));
  const keep = getByRole(container, "button", { name: "Keep items" }) as HTMLElement;
  keep.focus();
  (container.querySelector("button") as HTMLElement).focus(); // try to leave the dialog
  const found = describe(getByRole(container, "dialog"));
  console.log(`(c) inert=${inert}: ${found}, focus on ${focused()}`);
}
await act(() => root.unmount());
await cleanup();
