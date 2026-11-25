// file: acme-orders/web/src/perf/fullTable.test.tsx
import assert from "node:assert/strict";
import { test } from "node:test";
import { click, render } from "../../test/render.tsx";
import { OrderTable } from "../orders/OrderTable.tsx";
import { generateOrders } from "./generateOrders.ts";
import { createRenderLog, Measure } from "./measure.tsx";

// The baseline: the full table, one <tr> per order, as Acme had it before this lab.
test("the full table renders and re-renders every one of 5,000 rows", async () => {
  const orders = generateOrders(5000, { prefix: "B", currency: "USD", startNumber: 1 });
  const log = createRenderLog();
  const { container, unmount } = await render(
    <OrderTable orders={orders}>
      <table>
        <thead>
          <tr>
            <OrderTable.SortHeader column="total">Total</OrderTable.SortHeader>
          </tr>
        </thead>
        <Measure id="table" log={log}>
          <OrderTable.Rows>
            {(order) => (
              <Measure id="row" log={log}>
                <tr><td>{order.id}</td></tr>
              </Measure>
            )}
          </OrderTable.Rows>
        </Measure>
      </table>
    </OrderTable>,
  );
  assert.equal(container.querySelectorAll("tbody tr").length, 5000);
  const button = container.querySelector("th button");
  if (!(button instanceof HTMLElement)) throw new Error("no sort button");
  await click(button); // one sort: one commit
  assert.deepEqual(log.counts(), {
    table: { mount: 1, update: 1, "nested-update": 0 },
    row: { mount: 5000, update: 5000, "nested-update": 0 },
  });
  await unmount();
});
