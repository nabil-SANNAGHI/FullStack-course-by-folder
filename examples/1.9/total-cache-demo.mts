// file: examples/1.9/total-cache-demo.mts
import { queryObjects } from "node:v8";
import { OrderRow, TotalCache } from "./total-cache.mts";

const placed = new TotalCache();
const order = new OrderRow("A-1", "placed", [1_250, 500]);
placed.total(order);
console.log("placed, read twice:", placed.total(order), "computed:", placed.computed);

const drafts = new TotalCache();
const draft = new OrderRow("A-2", "draft", [990]);
drafts.total(draft);
console.log("draft, read twice:", drafts.total(draft), "computed:", drafts.computed);

const live = (): number => queryObjects(OrderRow, { format: "count" });
const before = live();
function priceMany(): void {
  for (let i = 0; i < 1_000; i += 1) placed.total(new OrderRow(`B-${i}`, "placed", [1]));
}
priceMany(); // 1,000 orders cached, then dropped by their only other owner
console.log("cached orders still alive:", live() - before);
