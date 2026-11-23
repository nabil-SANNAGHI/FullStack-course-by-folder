// file: examples/2.5/solutions/ex-tabs.test.tsx
import { cleanup } from "../dom.ts";
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { Tabs } from "./ex-tabs.tsx";

after(cleanup);

test("clicking a tab shows its panel and marks it selected", async () => {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(
    <Tabs initial="lines">
      <Tabs.List>
        <Tabs.Tab id="lines">Lines</Tabs.Tab>
        <Tabs.Tab id="notes">Notes</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel id="lines">L</Tabs.Panel>
      <Tabs.Panel id="notes">N</Tabs.Panel>
    </Tabs>,
  ));
  assert.equal(container.querySelector("section")?.textContent, "L");
  const notes = container.querySelectorAll("button")[1];
  await act(() => notes?.click());
  assert.equal(container.querySelector("section")?.textContent, "N");
  assert.equal(notes?.getAttribute("aria-selected"), "true");
  await act(() => root.unmount());
});

test("a part outside <Tabs> throws a clear error", () => {
  assert.throws(
    () => renderToString(<Tabs.Tab id="lines">Lines</Tabs.Tab>),
    { message: "<Tabs.Tab> must be used inside <Tabs>" },
  );
});
