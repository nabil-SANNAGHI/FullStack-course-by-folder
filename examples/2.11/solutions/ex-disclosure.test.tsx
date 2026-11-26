// file: examples/2.11/solutions/ex-disclosure.test.tsx
import { cleanup } from "../dom.ts";
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { getByRole, isExposed } from "../a11y.ts";
import { TaxBreakdown } from "./ex-disclosure.tsx";

after(cleanup);

test("the button reports and toggles the region it controls", async () => {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<TaxBreakdown />));
  const button = getByRole(container, "button", { name: "Show tax breakdown" });
  const regionId = button.getAttribute("aria-controls") ?? "";
  const region = document.getElementById(regionId);
  assert.ok(region, "aria-controls must point at an existing element");
  assert.equal(button.getAttribute("aria-expanded"), "false");
  assert.equal(isExposed(region), false);
  await act(() => (button as HTMLButtonElement).click());
  assert.equal(button.getAttribute("aria-expanded"), "true");
  assert.equal(isExposed(region), true);
  await act(() => root.unmount());
});
