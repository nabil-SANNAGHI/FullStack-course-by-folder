// file: examples/4.6/target.mts
// EventTarget against EventEmitter. Pick a case: node target.mts <mode>
import { EventEmitter, addAbortListener, getEventListeners, once } from "node:events";

const mode = process.argv[2] ?? "once";
const target = new EventTarget();
process.on("uncaughtException", (err) => {
  console.log("uncaughtException:", (err as Error).message);
});

if (mode === "once") {
  setImmediate(() => target.dispatchEvent(new CustomEvent("go", { detail: 42 })));
  const [event] = await once(target, "go");
  console.log("resolved with", event.constructor.name, "detail", event.detail);
} else if (mode === "throw" || mode === "reject") {
  if (mode === "throw") {
    target.addEventListener("go", () => {
      throw new Error("listener threw");
    });
  } else {
    target.addEventListener("go", async () => {
      await null;
      throw new Error("async listener rejected");
    });
  }
  target.addEventListener("go", () => console.log("second listener ran"));
  const result = target.dispatchEvent(new Event("go"));
  console.log("dispatchEvent returned", result);
  await new Promise((resolve) => setTimeout(resolve, 10));
} else if (mode === "error") {
  console.log("no 'error' listener:", target.dispatchEvent(new Event("error")));
} else if (mode === "shapes") {
  const signal = new AbortController().signal;
  console.log("signal instanceof EventTarget", signal instanceof EventTarget);
  console.log("'on' in signal", "on" in signal);
  console.log("'addEventListener' in emitter", "addEventListener" in new EventEmitter());
  const handler = { handleEvent: (e: Event) => console.log("object got", e.type) };
  target.addEventListener("go", handler);
  target.dispatchEvent(new Event("go"));
  console.log("listeners", getEventListeners(target, "go").length);
  const ac = new AbortController();
  const sub = addAbortListener(ac.signal, () => console.log("abort listener ran"));
  sub[Symbol.dispose](); // unsubscribe
  ac.abort();
  addAbortListener(ac.signal, () => console.log("late listener ran"));
  await new Promise((resolve) => setTimeout(resolve, 10));
}
