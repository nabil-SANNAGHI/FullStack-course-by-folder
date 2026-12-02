// file: examples/1.3/solutions/ex-revocable-view.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { OrderView, ViewLine } from "./ex-revocable-view.mts";
import { runPlugin } from "./ex-revocable-view.mts";

const order: OrderView = { id: "A-1002", lines: [{ sku: "CUP", quantity: 1 }] };

test("the plugin reads the view during the call", () => {
  let seen = "";
  runPlugin(order, (view) => {
    seen = `${view.id} ${view.lines.length}`;
  });
  assert.equal(seen, "A-1002 1");
});

test("root and nested views throw after the call", () => {
  let kept: OrderView | undefined;
  let keptLines: readonly ViewLine[] | undefined;
  runPlugin(order, (view) => {
    kept = view;
    keptLines = view.lines;
  });
  assert.throws(() => kept?.id, TypeError);
  assert.throws(() => keptLines?.length, TypeError);
});

test("a plugin that throws still has its view revoked", () => {
  let kept: OrderView | undefined;
  assert.throws(() =>
    runPlugin(order, (view) => {
      kept = view;
      throw new Error("plugin failed");
    }),
  );
  assert.throws(() => kept?.id, TypeError);
});
