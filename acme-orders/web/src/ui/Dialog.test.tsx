// file: acme-orders/web/src/ui/Dialog.test.tsx
import assert from "node:assert/strict";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { act, useRef, useState } from "react";
import { describe, getByRole, queryAllByRole } from "../../test/a11y.ts";
import { click, render } from "../../test/render.tsx";
import { Button } from "./Button.tsx";
import { Dialog } from "./Dialog.tsx";

// A page with an opener and a dialog. render() wraps it in StrictMode, as main.tsx does.
function Page({ onClose }: { onClose: () => void }) {
  const [open, setOpen] = useState(false);
  const keep = useRef<HTMLButtonElement>(null);
  const close = () => {
    onClose();
    setOpen(false);
  };
  return (
    <>
      <Button onClick={() => setOpen(true)}>Clear cart</Button>
      <Dialog open={open} title="Clear the cart?" initialFocusRef={keep} onClose={close}>
        <Button ref={keep} onClick={() => setOpen(false)}>Keep items</Button>
      </Dialog>
    </>
  );
}

// Counts the native calls (and still makes them), and the onClose calls.
function spy(t: TestContext) {
  const proto = HTMLDialogElement.prototype;
  const showModal = t.mock.method(proto, "showModal").mock;
  const close = t.mock.method(proto, "close").mock;
  const onClose = t.mock.fn();
  const calls = () => ({
    showModal: showModal.callCount(),
    close: close.callCount(),
    onClose: onClose.mock.callCount(),
  });
  return { onClose, calls };
}

// A keyboard user focuses the opener and presses it.
async function openFrom(container: HTMLElement): Promise<HTMLElement> {
  const opener = getByRole(container, "button", { name: "Clear cart" }) as HTMLElement;
  opener.focus();
  await click(opener);
  return opener;
}

test("open, the dialog is named by its title and focuses the ref", async (t) => {
  const { onClose, calls } = spy(t);
  const { container, unmount } = await render(<Page onClose={onClose} />);
  assert.equal(queryAllByRole(container, "dialog").length, 0); // closed: not exposed
  await openFrom(container);
  assert.equal(describe(getByRole(container, "dialog")), 'dialog "Clear the cart?"');
  assert.equal(describe(document.activeElement!), 'button "Keep items"');
  // Strict Mode ran the effect twice; the second run found it open and did nothing.
  assert.deepEqual(calls(), { showModal: 1, close: 0, onClose: 0 });
  await unmount();
});

test("close() (Escape's stand-in) calls onClose once; focus returns", async (t) => {
  const { onClose, calls } = spy(t);
  const { container, unmount } = await render(<Page onClose={onClose} />);
  const opener = await openFrom(container);
  await act(() => container.querySelector("dialog")?.close());
  assert.equal(queryAllByRole(container, "dialog").length, 0);
  assert.equal(document.activeElement, opener);
  assert.deepEqual(calls(), { showModal: 1, close: 1, onClose: 1 });
  await unmount();
});

test("closing through the open prop closes it once; focus returns", async (t) => {
  const { onClose, calls } = spy(t);
  const { container, unmount } = await render(<Page onClose={onClose} />);
  const opener = await openFrom(container);
  await click(getByRole(container, "button", { name: "Keep items" }) as HTMLElement);
  assert.equal(document.activeElement, opener);
  // onClose runs here too: the native close event fires however the dialog closed.
  assert.deepEqual(calls(), { showModal: 1, close: 1, onClose: 1 });
  await unmount();
});

test("unmounted while open: no dialog stays open, no stray close", async (t) => {
  const { onClose, calls } = spy(t);
  const { container, unmount } = await render(
    <Dialog open title="Clear the cart?" onClose={onClose}>Gone soon</Dialog>,
  );
  assert.equal(container.querySelector("dialog")?.open, true); // open from the start
  await unmount();
  // Removed from the document, so nothing is modal; close() was never called.
  assert.equal(document.querySelector("dialog"), null);
  assert.deepEqual(calls(), { showModal: 1, close: 0, onClose: 0 });
});
