// file: examples/4.8/log-demo.mts
// Runs the prototype logger: one line shape, an error chain, the level gate, a child
// and a value JSON cannot print.
import { AppError } from "../../acme-orders/src/lib/errors.mts";
import { createLogger } from "./log.mts";

const lines: string[] = [];
const clock = () => new Date("2026-12-21T02:10:00.000Z"); // fixed: stable output
const log = createLogger({ sink: (line) => lines.push(line), clock });

log.info("order stored", { tenantId: "t1", orderId: "o-17" });
const down = new Error("connect ECONNREFUSED");
log.error("save failed", {
  err: new AppError("SAVE_FAILED", "store down", { cause: down }),
});
log.child({ component: "store" }).warn("slow query", { ms: 840 });

let reads = 0;
const fields = { get total() { reads++; return 42; } };
log.debug("dropped", fields); // threshold is info: the getter is never read
console.log("after debug: reads", reads, "lines", lines.length);
log.info("kept", fields);
console.log("after info: reads", reads, "isLevelEnabled(debug)",
  log.isLevelEnabled("debug"));

const loop: Record<string, unknown> = {};
loop.self = loop; // JSON.stringify throws a TypeError on this
log.info("circular", loop);
log.info("bigint", { n: 1n }); // and on this

// Lines over 90 characters are re-printed indented, for the book's page width.
for (const line of lines) {
  console.log(line.length <= 90 ? line : JSON.stringify(JSON.parse(line), null, 1));
}
