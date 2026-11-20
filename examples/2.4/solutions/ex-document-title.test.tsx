// file: examples/2.4/solutions/ex-document-title.test.tsx
import { cleanup } from "../dom.ts";
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { act, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { useDocumentTitle } from "./ex-document-title.ts";

// A tiny test component: it only calls the hook.
function OrderPage({ orderId }: { orderId: string }) {
  useDocumentTitle(`Order ${orderId}`);
  return <h1>Order {orderId}</h1>;
}

after(cleanup);

test("sets the title, follows changes and restores it on unmount", async () => {
  document.title = "Acme Orders";
  const root = createRoot(document.createElement("div"));
  // Strict Mode runs setup, cleanup, setup on mount: the restore must survive it.
  await act(() => root.render(<StrictMode><OrderPage orderId="A-1" /></StrictMode>));
  assert.equal(document.title, "Order A-1");
  await act(() => root.render(<StrictMode><OrderPage orderId="B-2" /></StrictMode>));
  assert.equal(document.title, "Order B-2");
  await act(() => root.unmount());
  assert.equal(document.title, "Acme Orders");
});
