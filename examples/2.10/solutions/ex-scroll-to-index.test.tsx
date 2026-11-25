// file: examples/2.10/solutions/ex-scroll-to-index.test.tsx
import { cleanup } from "../dom.ts";
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { scrollTopFor, WindowedList } from "./ex-scroll-to-index.tsx";

after(cleanup);

test("scrollTopFor clamps to the top and the bottom", () => {
  assert.equal(scrollTopFor(-5, 100), 0);
  assert.equal(scrollTopFor(10, 100), 320); // 10 rows of 32 px
  assert.equal(scrollTopFor(99, 100), 2880); // 100 * 32 - 320: the last full window
});

test("Go to 500 shows Item 500 as the first visible row", async () => {
  const items = Array.from({ length: 10_000 }, (_, i) => i);
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<WindowedList items={items} jumpTo={500} />));
  await act(() => container.querySelector("button")?.click());
  const rendered = [...container.querySelectorAll(".item")].map((e) => e.textContent);
  assert.equal(rendered[0], "Item 497"); // 3 rows of overscan above
  assert.equal(rendered[3], "Item 500");
  await act(() => root.unmount());
});
