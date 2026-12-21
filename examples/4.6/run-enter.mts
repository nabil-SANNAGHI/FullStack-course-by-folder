// file: examples/4.6/run-enter.mts
// An async function that sets the context with enterWith, run or withScope.
// Run it with one mode: enter, run or scope.
import { AsyncLocalStorage } from "node:async_hooks";

const requests = new AsyncLocalStorage<string>();
const show = (label: string): void =>
  console.log(label.padEnd(24), requests.getStore() ?? "none");

async function handle(mode: string): Promise<void> {
  if (mode === "enter") {
    requests.enterWith("req-1");
  } else if (mode === "run") {
    return requests.run("req-1", () => handle("body"));
  } else if (mode === "scope") {
    using _scope = requests.withScope("req-1");
    await handle("body");
    return;
  }
  show("handler, before await");
  await null;
  show("handler, after await");
}

const mode = process.argv[2] ?? "enter";
const done = handle(mode);
show("caller, after the call");
await done;
show("caller, after await");
setTimeout(() => show("timer the caller starts"), 1);
