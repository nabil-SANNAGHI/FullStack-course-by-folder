// file: examples/4.6/awaited.mts
// Waiting for events with a promise. Pick a case: node awaited.mts <mode>
import { EventEmitter, on, once } from "node:events";

const mode = process.argv[2] ?? "once";
const e = new EventEmitter();
const names = () => JSON.stringify(e.eventNames());
const fail = (err: unknown) => {
  const x = err as NodeJS.ErrnoException;
  console.log("rejected:", x.name, x.code ?? "-", x.message);
};
const ac = new AbortController();

if (mode === "once") {
  setImmediate(() => e.emit("ready", 1, "two"));
  console.log("resolved", await once(e, "ready"));
} else if (mode === "error") {
  setImmediate(() => e.emit("error", new Error("bad")));
  await once(e, "ready").catch(fail);
} else if (mode === "abort") {
  setImmediate(() => ac.abort());
  await once(e, "ready", { signal: ac.signal }).catch(fail);
} else if (mode === "late") {
  e.emit("ready", 1); // the event comes first
  setImmediate(() => ac.abort()); // stands in for "waits for ever"
  await once(e, "ready", { signal: ac.signal }).catch(fail);
} else if (mode === "missed") {
  setImmediate(() => {
    for (let i = 1; i <= 3; i++) e.emit("n", i);
  });
  console.log("once saw only", await once(e, "n"), "listeners", e.listenerCount("n"));
} else if (mode === "on") {
  const events = on(e, "n", { signal: ac.signal }); // listening starts here
  for (let i = 1; i <= 3; i++) e.emit("n", i); // before the loop reads
  const seen: unknown[] = [];
  try {
    for await (const [value] of events) {
      seen.push(value);
      if (seen.length === 3) ac.abort();
    }
  } catch (err) {
    fail(err);
  }
  console.log("on saw", seen);
} else if (mode === "break") {
  const events = on(e, "n");
  e.emit("n", 1);
  for await (const [value] of events) {
    console.log("first", value);
    break;
  }
} else if (mode === "close") {
  const events = on(e, "n", { close: ["done"] });
  e.emit("n", 1);
  e.emit("done");
  for await (const [value] of events) console.log("got", value);
  console.log("loop ended normally");
} else if (mode === "loop-error") {
  const events = on(e, "n");
  e.emit("error", new Error("loop err"));
  try {
    for await (const [value] of events) console.log("got", value);
  } catch (err) {
    fail(err);
  }
}
console.log("eventNames", names());
