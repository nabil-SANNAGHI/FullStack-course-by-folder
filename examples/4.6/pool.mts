// file: examples/4.6/pool.mts
// A callback pool takes a job in request A and runs it for request B.
// Run it with one mode: plain, resource, bind or emitter.
import { AsyncLocalStorage, AsyncResource } from "node:async_hooks";
import { EventEmitter, EventEmitterAsyncResource } from "node:events";

const requests = new AsyncLocalStorage<string>();
const show = (label: string): void =>
  console.log(label.padEnd(26), requests.getStore() ?? "none");

const queue: Array<() => void> = [];
const drain = (): void => void queue.splice(0).forEach((job) => job());

const mode = process.argv[2] ?? "plain";
if (mode === "plain") {
  requests.run("A", () => queue.push(() => show("job queued in A")));
} else if (mode === "resource") {
  requests.run("A", () => {
    const resource = new AsyncResource("Job");
    queue.push(() => resource.runInAsyncScope(() => show("job in a resource")));
  });
} else if (mode === "bind") {
  requests.run("A", () => queue.push(AsyncResource.bind(() => show("job via bind"))));
} else {
  const plain = requests.run("A", () => new EventEmitter());
  const tracked = requests.run("A", () => new EventEmitterAsyncResource({ name: "Q" }));
  const buses = [["plain emitter", plain], ["resource emitter", tracked]] as const;
  for (const [label, bus] of buses) {
    bus.on("saved", () => show(`${label}, made in A`));
    requests.run("B", () => bus.emit("saved"));
  }
}
requests.run("B", drain);
