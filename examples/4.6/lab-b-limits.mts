// file: examples/4.6/lab-b-limits.mts
// Lab B (4.6.12): three failures that `publish` does not contain. One mode each.
// Run from acme-orders: node ../examples/4.6/lab-b-limits.mts <order|error|async>
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { ServerEvents, withEvents } from
  "../../acme-orders/server/src/events/server-events.mts";
import { openOrderStore } from "../../acme-orders/server/src/store/file-store.mts";

const mode = process.argv[2] ?? "order";
const events = new ServerEvents();
if (mode === "order") {
  events.on("order.stored", () => {
    throw new Error("first listener fails");
  });
  events.on("order.stored", () => console.log("second listener ran"));
  events.on("error", (error) => console.log("error listener got:", error.message));
} else if (mode === "error") {
  events.on("order.stored", () => {
    throw new Error("first listener fails");
  });
  events.on("error", () => {
    throw new Error("error listener fails");
  });
} else {
  events.on("order.stored", async () => {
    throw new Error("async listener fails");
  });
}

const dir = await mkdtemp(path.join(os.tmpdir(), "events-limits-"));
try {
  await using store = withEvents(await openOrderStore(dir), events);
  try {
    await store.put({ ref: "R1", tenantId: "t1", currency: "EUR", lines: [] });
    console.log("put resolved");
  } catch (error) {
    console.log("put rejected:", (error as Error).message);
  }
  console.log("stored:", store.size);
  await sleep(50); // an async rejection surfaces here, not inside put
  console.log("still running");
} finally {
  await rm(dir, { recursive: true, force: true });
}
