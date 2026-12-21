// file: examples/4.4/kinds.mts
import { EventEmitter } from "node:events";
import {
  Duplex,
  PassThrough,
  Readable,
  Transform,
  Writable,
  getDefaultHighWaterMark,
} from "node:stream";

const r = new Readable({ read() {} });
const w = new Writable({ write(_chunk, _enc, done) { done(); } });
const d = new Duplex({ read() {}, write(_chunk, _enc, done) { done(); } });
const t = new Transform({ transform(chunk, _enc, done) { done(null, chunk); } });

const rows: [string, Readable | Writable | Duplex | Transform][] = [
  ["Readable", r], ["Writable", w], ["Duplex", d], ["Transform", t],
];
for (const [name, s] of rows) {
  const flags = `readable ${"readable" in s && s.readable}`
    + ` writable ${"writable" in s && s.writable}`;
  console.log(name.padEnd(9), "EventEmitter", s instanceof EventEmitter, "|", flags);
}
console.log("Transform instanceof Duplex:", t instanceof Duplex);
console.log("Duplex instanceof Readable:", d instanceof Readable);
console.log("Duplex instanceof Writable:", d instanceof Writable);
console.log("PassThrough instanceof Transform:", new PassThrough() instanceof Transform);

console.log("default marks: bytes", getDefaultHighWaterMark(false),
  "| objects", getDefaultHighWaterMark(true));
console.log("Readable:", r.readableHighWaterMark, "| Writable:", w.writableHighWaterMark,
  "| Transform:", t.readableHighWaterMark, "and", t.writableHighWaterMark);
const o = new Readable({ objectMode: true, read() {} });
console.log("objectMode Readable:", o.readableHighWaterMark);

const chunks = async (src: Readable): Promise<string[]> => {
  const seen: string[] = [];
  for await (const c of src) seen.push(typeof c === "string" ? c : c.constructor.name);
  return seen;
};
console.log("from('hello'):", await chunks(Readable.from("hello")));
console.log("from(Buffer):", await chunks(Readable.from(Buffer.from("hello"))));
