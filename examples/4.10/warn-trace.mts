// file: examples/4.10/warn-trace.mts
// The 11th listener for one event name on one emitter: Node.js prints a
// MaxListenersExceededWarning. Run with --trace-warnings the warning carries the
// stack of the `on` call that crossed the limit.
// Usage: node --trace-warnings examples/4.10/warn-trace.mts
import { EventEmitter } from "node:events";

const bus = new EventEmitter();
function attachForRequest(id: number): void {
  bus.on("tick", () => void id);
}
for (let id = 1; id <= 11; id++) attachForRequest(id);
