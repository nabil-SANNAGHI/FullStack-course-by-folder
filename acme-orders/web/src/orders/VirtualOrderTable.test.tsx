// file: acme-orders/web/src/orders/VirtualOrderTable.test.tsx
import assert from "node:assert/strict";
import { test } from "node:test";
import { act } from "react";
import { click, render } from "../../test/render.tsx";
import { generateOrders } from "../perf/generateOrders.ts";
import { createRenderLog, Measure } from "../perf/measure.tsx";
import type { RenderLog } from "../perf/measure.tsx";
import type { Order } from "./OrderTable.tsx";
import { VirtualOrderTable } from "./VirtualOrderTable.tsx";

const many = generateOrders(5000, { prefix: "B", currency: "USD", startNumber: 1 });
// Defaults: 36 px rows, a 432 px viewport (12 rows) and 5 rows of overscan.

type Options = { onOpen?: (id: string) => void; log?: RenderLog };

// Cells with a button, like OrderHistory's; with a log, a Profiler inside each row.
function table(orders: readonly Order[], { onOpen = () => {}, log }: Options = {}) {
  const cells = (order: Order) => (
    <>
      <td><button type="button" onClick={() => onOpen(order.id)}>{order.id}</button></td>
      <td>{order.customer}</td>
      <td>{order.placedAt}</td>
      <td>{order.status}</td>
      <td>{order.total.amountMinor}</td>
    </>
  );
  return (
    <VirtualOrderTable orders={orders} empty="No orders yet.">
      {(order) => log === undefined ? cells(order) : (
        <Measure id={order.id} log={log}>{cells(order)}</Measure>
      )}
    </VirtualOrderTable>
  );
}

const rows = (container: HTMLElement) =>
  Array.from(container.querySelectorAll("tbody tr[aria-rowindex]"));
const rowIndexes = (container: HTMLElement) =>
  rows(container).map((row) => Number(row.getAttribute("aria-rowindex")));
const spacers = (container: HTMLElement) =>
  container.querySelectorAll("tbody tr[aria-hidden]").length;

// happy-dom stores scrollTop and delivers the event; it does no layout (Section 2.10.7).
async function scrollTo(container: HTMLElement, top: number): Promise<void> {
  const viewport = container.querySelector(".order-viewport");
  if (!(viewport instanceof HTMLElement)) throw new Error("no viewport");
  viewport.scrollTop = top;
  await act(() => viewport.dispatchEvent(new Event("scroll")));
}

function button(container: HTMLElement, name: string): HTMLElement {
  const found = [...container.querySelectorAll("button")].find(
    (candidate) => candidate.textContent === name,
  );
  if (found === undefined) throw new Error(`no button "${name}"`);
  return found;
}

test("5,000 orders put 17 rows in the DOM and tell the full size", async () => {
  const { container, unmount } = await render(table(many));
  // first 0, last ceil(432 / 36) + 5 = 17; aria-rowindex counts the header as row 1.
  assert.equal(rows(container).length, 17);
  assert.deepEqual(rowIndexes(container).slice(0, 2), [2, 3]);
  assert.equal(container.querySelector("table")?.getAttribute("aria-rowcount"), "5001");
  assert.equal(spacers(container), 1); // below the window only
  await unmount();
});

test("a scroll moves the window to the rows in view", async () => {
  const { container, unmount } = await render(table(many));
  await scrollTo(container, 3600); // row 100 is the first in view
  // first 100 - 5 = 95, last ceil(4032 / 36) + 5 = 117: indexes 95 + 2 to 116 + 2.
  assert.equal(rowIndexes(container)[0], 97);
  assert.equal(rowIndexes(container).at(-1), 118);
  assert.equal(spacers(container), 2);
  await unmount();
});

test("sorting by total applies to all orders, not only the window", async () => {
  const { container, unmount } = await render(table(many));
  await click(button(container, "Total")); // ascending
  await click(button(container, "Total")); // descending
  const largest = Math.max(...many.map((order) => order.total.amountMinor));
  const firstTotal = rows(container)[0]?.lastElementChild?.textContent;
  assert.equal(firstTotal, String(largest));
  await unmount();
});

test("three orders render without spacers; no orders show the empty text", async () => {
  const few = await render(table(many.slice(0, 3)));
  assert.deepEqual(rowIndexes(few.container), [2, 3, 4]);
  assert.equal(spacers(few.container), 0);
  await few.unmount();
  const none = await render(table([]));
  assert.equal(none.container.querySelector(".empty")?.textContent, "No orders yet.");
  await none.unmount();
});

test("the cells' handlers receive their own order", async () => {
  const opened: string[] = [];
  const onOpen = (id: string) => opened.push(id);
  const { container, unmount } = await render(table(many, { onOpen }));
  await scrollTo(container, 3600);
  const id = rows(container)[3]?.querySelector("button")?.textContent ?? "";
  await click(button(container, id)); // the fourth row in the window
  assert.deepEqual(opened, [id]);
  await unmount();
});

test("one commit mounts the window; a scroll mounts only entering rows", async () => {
  const log = createRenderLog();
  const { container, unmount } = await render(
    <Measure id="table" log={log}>{table(many, { log })}</Measure>,
  );
  const mounts = () =>
    Object.entries(log.counts()).filter(([id, c]) => id !== "table" && c.mount > 0);
  assert.deepEqual(log.counts().table, { mount: 1, update: 0, "nested-update": 0 });
  assert.equal(mounts().length, 17);
  log.clear();
  await scrollTo(container, 108); // 3 rows down: last becomes ceil(540 / 36) + 5 = 20
  assert.deepEqual(log.counts().table, { mount: 0, update: 1, "nested-update": 0 });
  // The only mounts are the three new rows at the bottom of the window.
  const bottom = rows(container).slice(-3).map((row) => row.querySelector("button"));
  assert.deepEqual(mounts().map(([id]) => id), bottom.map((b) => b?.textContent));
  await unmount();
});
