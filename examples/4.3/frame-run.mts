// file: examples/4.3/frame-run.mts
import { FrameError, FrameParser, encode } from "./frame-toy.mts";

const texts = ["hello", "caf\u00e9 \u20ac", ""];
const wire = Buffer.concat(texts.map(encode));
const show = (label: string, found: string[], p: FrameParser): void => {
  console.log(label.padEnd(18), JSON.stringify(found), "pending", p.pendingBytes);
};

console.log("wire hex:", wire.toString("hex"));
console.log("chars:", texts[1]?.length, "| bytes:", Buffer.byteLength(texts[1] ?? ""));

let p = new FrameParser();
show("whole", p.push(wire), p);

p = new FrameParser();
const bytewise: string[] = [];
let pushesWithFrames = 0;
for (const byte of wire) {
  const found = p.push(Uint8Array.of(byte));
  if (found.length > 0) pushesWithFrames += 1;
  bytewise.push(...found);
}
show("1-byte pieces", bytewise, p);
console.log("pushes that returned frames:", pushesWithFrames, "of", wire.length);

p = new FrameParser();
show("glued, 2 frames", p.push(Buffer.concat([encode("a"), encode("b")])), p);
p = new FrameParser();
show("2 header bytes", p.push(wire.subarray(0, 2)), p);
show("all but last byte", p.push(wire.subarray(2, wire.length - 1)), p);
show("last byte", p.push(wire.subarray(wire.length - 1)), p);

p = new FrameParser();
try {
  p.push(Uint8Array.of(0xff, 0xff, 0xff, 0xff));
} catch (error) {
  console.log(error instanceof FrameError, (error as Error).message);
}
try {
  p.push(encode("ok"));
} catch (error) {
  console.log("after failure:", (error as Error).message);
}

p = new FrameParser();
const bad = Uint8Array.of(255, 255, 255, 255);
const glued = Buffer.concat([encode("good1"), encode("good2"), bad]);
try {
  console.log("returned:", p.push(glued));
} catch (error) {
  console.log("two good frames, then a bad header, one chunk:", (error as Error).message);
}

let every = 0;
for (let cut = 0; cut <= wire.length; cut += 1) {
  const q = new FrameParser();
  const got = [...q.push(wire.subarray(0, cut)), ...q.push(wire.subarray(cut))];
  if (got.join("|") === texts.join("|") && q.pendingBytes === 0) every += 1;
}
console.log("two-piece splits ok:", every, "of", wire.length + 1);

let seed = 43;
const next = (): number => {
  seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
  return seed >>> 16;
};
let random = 0;
for (let run = 0; run < 1000; run += 1) {
  const q = new FrameParser();
  const got: string[] = [];
  for (let at = 0; at < wire.length; ) {
    const size = 1 + (next() % 7);
    got.push(...q.push(wire.subarray(at, at + size)));
    at += size;
  }
  if (got.join("|") === texts.join("|") && q.pendingBytes === 0) random += 1;
}
console.log("random piecings ok (seed 43):", random, "of 1000");
