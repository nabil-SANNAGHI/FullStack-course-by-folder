// file: examples/2.11/solutions/ex-audit.test.tsx
import { cleanup } from "../dom.ts";
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { auditAccessibility } from "./ex-audit.ts";

after(cleanup);

// One mistake of each kind.
function BrokenPage() {
  return (
    <main>
      <label htmlFor="coupon">Coupon</label>
      <input id="coupon" aria-describedby="missing-hint" />
      <button type="button">
        <svg aria-hidden="true" width="16" height="16" />
      </button>
      <a href="/help" tabIndex={3}>Help</a>
      <div aria-hidden="true">
        <button type="button">Hidden action</button>
      </div>
    </main>
  );
}

test("reports one problem of each kind, then none after unmount", async () => {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<BrokenPage />));
  const problems = auditAccessibility(container);
  console.log(problems.join("\n"));
  assert.deepEqual(problems, [
    '<input> aria-describedby="missing-hint": no element with this id',
    "<button> button has no accessible name",
    '<a> tabindex="3": positive tab order',
    "<button> focusable inside aria-hidden",
  ]);
  await act(() => root.unmount());
  assert.deepEqual(auditAccessibility(container), []);
});
