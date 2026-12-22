// file: examples/4.8/log-burst.mts
// Writes 20,000 log lines to stdout through the prototype logger, then ends the
// process one of four ways: natural | exit | exitcode | callback.
import { createLogger } from "./log.mts";

const mode = process.argv[2] ?? "natural";
const total = 20_000;
let refused = 0; // write() calls that returned false (Section 4.4.4)
let bytes = 0;
const sink = (line: string): void => {
  bytes += line.length + 1;
  if (!process.stdout.write(`${line}\n`)) refused++;
};
const clock = () => new Date("2026-12-22T09:00:00.000Z");
const log = createLogger({ sink, clock, base: { service: "acme-orders" } });

for (let i = 0; i < total; i++) {
  log.info("order stored", { orderId: `o-${i}`, requestId: "r-1" });
}
console.error(`mode=${mode} lines=${total} bytes=${bytes} false=${refused}`);
console.error(`queued=${process.stdout.writableLength}`);

if (mode === "exit") process.exit(70);
if (mode === "exitcode") process.exitCode = 70;
if (mode === "callback") process.stdout.write("", () => process.exit(70));
