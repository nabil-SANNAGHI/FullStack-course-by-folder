// file: examples/4.8/process-warning.mts
// A process warning is printed and emitted as an event; it is not an error.
import { EventEmitter } from "node:events";

process.on("warning", (warning) => {
  const code = (warning as NodeJS.ErrnoException).code;
  console.log(`event: ${warning.name} code=${String(code)}`);
});
process.emitWarning("custom thing", { code: "ACME_W1", type: "AcmeWarning" });

const emitter = new EventEmitter();
for (let i = 0; i < 11; i++) emitter.on("tick", () => undefined);
