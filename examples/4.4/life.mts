// file: examples/4.4/life.mts
import { PassThrough, Readable, Transform, Writable } from "node:stream";
import { finished, pipeline } from "node:stream/promises";
import { finished as finishedCallback } from "node:stream";

const mode = process.argv[2] ?? "pipeline";
const seen: string[] = [];

// Record the events of one stream under a name.
function watch<T extends NodeJS.EventEmitter>(name: string, stream: T): T {
  for (const event of ["end", "finish", "close"]) {
    stream.on(event, () => seen.push(`${name}.${event}`));
  }
  stream.on("error", (error: Error) => seen.push(`${name}.error(${error.message})`));
  return stream;
}

function line(failOn: string | null) {
  const src = watch("src", Readable.from(["row1", "row2", "row3"]));
  const mid = watch("mid", new Transform({
    objectMode: true,
    transform(row: string, _encoding, callback) {
      if (row === failOn) callback(new Error("bad row"));
      else callback(null, row);
    },
  }));
  const out = watch("out", new Writable({
    objectMode: true,
    write(_row, _encoding, callback) { callback(); },
  }));
  return { src, mid, out };
}

const tick = () => new Promise((resolve) => setImmediate(resolve));

if (mode === "pipe" || mode === "pipe-bare") {
  const { src, mid, out } = line("row2");
  if (mode === "pipe-bare") {
    mid.removeAllListeners("error"); // now nothing handles the error
    process.once("uncaughtException", (e) => seen.push(`uncaught(${e.message})`));
  }
  src.pipe(mid).pipe(out);
  await tick();
  console.log(seen.join(" "));
  console.log(`destroyed src ${src.destroyed} mid ${mid.destroyed} out ${out.destroyed}`);
} else if (mode === "pipeline" || mode === "order") {
  const { src, mid, out } = line(mode === "order" ? null : "row2");
  try {
    await pipeline(src, mid, out);
    console.log("resolved");
  } catch (error) {
    console.log("rejected:", (error as Error).message);
  }
  await tick();
  console.log(seen.join(" "));
  console.log(`destroyed src ${src.destroyed} mid ${mid.destroyed} out ${out.destroyed}`);
} else if (mode === "finished") {
  const a = watch("a", new PassThrough());
  const done = finished(a).then(() => "resolved", (e: NodeJS.ErrnoException) =>
    `rejected: ${e.message} (${e.code})`);
  a.destroy(); // no error given
  console.log("promise form:", await done);
  console.log(`events ${seen.join(" ")}, errored ${String(a.errored)}`);
  const b = new PassThrough();
  const called = new Promise<string>((resolve) => {
    finishedCallback(b, (error) => resolve(`callback got: ${error?.message}`));
  });
  b.on("error", () => {}); // destroy(err) emits 'error'; handled here
  b.destroy(new Error("disk full"));
  console.log(await called);
} else {
  // A sink that destroys itself after its first write.
  const sink = new Writable({
    objectMode: true,
    write(_row, _encoding, callback) { this.destroy(); callback(); },
  });
  try {
    await pipeline(Readable.from(["a", "b", "c"]), sink);
    console.log("resolved");
  } catch (error) {
    console.log("rejected:", (error as NodeJS.ErrnoException).code);
  }
}
