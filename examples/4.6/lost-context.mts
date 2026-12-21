// file: examples/4.6/lost-context.mts
// Where the context is lost: a listener, a callback queue, and the repairs.
// Run it with one mode: emitter, repair, queue or once.
import { AsyncLocalStorage } from "node:async_hooks";
import { EventEmitter, once } from "node:events";

const requests = new AsyncLocalStorage<string>();
const show = (label: string): void =>
  console.log(label.padEnd(30), requests.getStore() ?? "none");
const tick = (): Promise<void> => new Promise((done) => setImmediate(done));

const bus = new EventEmitter();
const jobs: Array<() => void> = [];
const pump = (): void => void jobs.splice(0).forEach((job) => job());

async function main(mode: string): Promise<void> {
  if (mode === "emitter") {
    requests.run("A", () => bus.on("saved", () => show("listener made in A")));
    requests.run("B", () => bus.emit("saved"));
    bus.emit("saved");
  } else if (mode === "repair") {
    const snapshot = requests.run("A", () => AsyncLocalStorage.snapshot());
    requests.run("A", () => {
      bus.on("saved", AsyncLocalStorage.bind(() => show("bind, made in A")));
      bus.on("saved", () => snapshot(() => show("snapshot, taken in A")));
    });
    requests.run("B", () => bus.emit("saved"));
  } else if (mode === "queue") {
    requests.run("A", () => {
      jobs.push(() => show("callback job from A"));
      void tick().then(() => show("promise job from A"));
    });
    await requests.run("B", async () => (await tick(), pump()));
  } else if (mode === "once") {
    const waiting = requests.run("A", async () => {
      await once(bus, "saved");
      show("await once(...) in A");
    });
    requests.run("B", () => bus.emit("saved"));
    await waiting;
  }
}

await main(process.argv[2] ?? "emitter");
