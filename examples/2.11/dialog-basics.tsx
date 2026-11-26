// file: examples/2.11/dialog-basics.tsx
import { cleanup } from "./dom.ts";
import { act, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { describe, getByRole, queryAllByRole } from "./a11y.ts";
import { ConfirmDialog } from "./confirm-dialog.tsx";

function Page() {
  const [open, setOpen] = useState(false);
  const keep = useRef<HTMLButtonElement>(null);
  return (
    <main>
      <button type="button" onClick={() => setOpen(true)}>Clear cart</button>
      <ConfirmDialog open={open} title="Clear the cart?" onClose={() => setOpen(false)}
        initialFocusRef={keep}>
        <button type="button" ref={keep} onClick={() => setOpen(false)}>
          Keep items
        </button>
      </ConfirmDialog>
    </main>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<Page />));
const dialog = container.querySelector("dialog")!;
const report = (label: string) =>
  console.log(`${label}: dialogs exposed=${queryAllByRole(container, "dialog").length} ` +
    `open=${dialog.open} focus=${describe(document.activeElement!)}`);

const opener = getByRole(container, "button", { name: "Clear cart" }) as HTMLElement;
opener.focus();
report("closed");
await act(async () => opener.click());
report("opened");
console.log(`  ${describe(getByRole(container, "dialog"))}`);
const keepButton = getByRole(container, "button", { name: "Keep items" }) as HTMLElement;
await act(async () => keepButton.click());
report("kept  ");
await act(() => root.unmount());
await cleanup();
