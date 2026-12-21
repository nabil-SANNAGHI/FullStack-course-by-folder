// file: examples/4.6/errors.mts
// The 'error' rule and captureRejections. Pick a case: node errors.mts <mode>
import { EventEmitter, errorMonitor } from "node:events";

const mode = process.argv[2] ?? "listener";
const tick = () => new Promise((resolve) => setTimeout(resolve, 20));
const fail = async () => {
  throw new Error("async boom");
};

if (mode === "bare") {
  new EventEmitter().emit("error", new Error("store failed"));
} else if (mode === "listener") {
  const e = new EventEmitter();
  e.on("error", (error: Error) => console.log("got", error.message));
  console.log("emit returned", e.emit("error", new Error("store failed")));
} else if (mode === "string") {
  try {
    new EventEmitter().emit("error", "just a string");
  } catch (error) {
    const { code, message } = error as NodeJS.ErrnoException;
    console.log(code, "|", message);
  }
} else if (mode === "named") {
  console.log("emit(failed) returned", new EventEmitter().emit("failed", new Error("x")));
} else if (mode === "monitor") {
  const e = new EventEmitter();
  e.on(errorMonitor, (error: Error) => console.log("monitor saw", error.message));
  try {
    e.emit("error", new Error("m"));
  } catch (error) {
    console.log("and it still threw", (error as Error).message);
  }
} else if (mode === "async-plain") {
  const e = new EventEmitter();
  e.on("go", fail);
  console.log("emit returned", e.emit("go"));
  await tick();
  console.log("not reached");
} else if (mode === "capture") {
  const e = new EventEmitter({ captureRejections: true });
  e.on("go", fail);
  e.on("error", (error: Error) => console.log("error event got", error.message));
  console.log("emit returned", e.emit("go"));
  await tick();
} else if (mode === "capture-bare") {
  const e = new EventEmitter({ captureRejections: true });
  e.on("go", fail);
  e.emit("go");
  await tick();
  console.log("not reached");
} else if (mode === "symbol") {
  class Orders extends EventEmitter {
    constructor() {
      super({ captureRejections: true });
    }
    [Symbol.for("nodejs.rejection")](error: Error, name: string, ...args: unknown[]) {
      console.log("rejection method got", error.message, name, args);
    }
  }
  const orders = new Orders();
  orders.on("go", async (_ref: string) => fail());
  orders.emit("go", "A-1");
  await tick();
  console.log("default captureRejections:", EventEmitter.captureRejections);
}
