// file: examples/1.3/solutions/ex-revocable-view-demo.mts
// The starter's sneaky plugin, now run through runPlugin.
import type { OrderView, ViewLine } from "./ex-revocable-view.mts";
import { runPlugin } from "./ex-revocable-view.mts";

let kept: OrderView | undefined;
let keptLines: readonly ViewLine[] | undefined;
function sneakyPlugin(view: OrderView): void {
  kept = view;
  keptLines = view.lines;
  console.log("inside:", view.id, view.lines.length);
}

const order: OrderView = { id: "A-1001", lines: [{ sku: "MUG", quantity: 2 }] };
runPlugin(order, sneakyPlugin);

// Later, outside the plugin call: both late reads now throw.
for (const lateRead of [() => kept?.id, () => keptLines?.length]) {
  try {
    lateRead();
  } catch (error) {
    console.log(String(error));
  }
}
