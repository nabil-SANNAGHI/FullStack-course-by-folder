// file: examples/2.11/solutions/ex-vertical-tabs.test.tsx
import { cleanup } from "../dom.ts";
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { getByRole, nameOf, queryAllByRole } from "../a11y.ts";
import { VerticalTabs } from "./ex-vertical-tabs.tsx";

after(cleanup);

test("arrows, Home and End move focus; one tab is the Tab stop", async () => {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<VerticalTabs />));
  const tablist = getByRole(container, "tablist", { name: "Order" });
  assert.equal(tablist.getAttribute("aria-orientation"), "vertical");
  (getByRole(container, "tab", { name: "Details" }) as HTMLElement).focus();

  const focused: string[] = [];
  for (const key of ["ArrowDown", "ArrowDown", "ArrowDown", "ArrowUp", "End", "Home"]) {
    const target = document.activeElement!;
    await act(async () => {
      target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    });
    focused.push(nameOf(document.activeElement!));
    const stops = queryAllByRole(container, "tab").filter(
      (tab) => (tab as HTMLElement).tabIndex === 0,
    );
    assert.deepEqual(stops, [document.activeElement]); // exactly one, the focused tab
  }
  assert.deepEqual(focused, ["Payment", "History", "Details", "History", "History",
    "Details"]);
  const panel = getByRole(container, "tabpanel");
  assert.equal(nameOf(panel), "Details");
  await act(() => root.unmount());
});
