// file: examples/4.4/gzip.mts
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGunzip, createGzip } from "node:zlib";

async function collect(...stages: Transform[]): Promise<Buffer> {
  const chunks: Buffer[] = [];
  await pipeline(
    Readable.from([Buffer.from("hello ".repeat(1000))]),
    ...(stages as [Transform]),
    async function (source: AsyncIterable<Buffer>) {
      for await (const chunk of source) chunks.push(chunk);
    },
  );
  return Buffer.concat(chunks);
}

const gz = createGzip();
console.log("gzip is a Transform:", gz instanceof Transform);
const packed = await collect(gz);
console.log("bytes in 6000, out", packed.length, "magic", packed.toString("hex", 0, 2));

const chunks: Buffer[] = [];
await pipeline(
  Readable.from([packed]),
  createGunzip(),
  async function (source: AsyncIterable<Buffer>) {
    for await (const chunk of source) chunks.push(chunk);
  },
);
console.log("gunzip restored", Buffer.concat(chunks).length);

try {
  await pipeline(Readable.from([Buffer.from("not gzip")]), createGunzip(), async (s) => {
    for await (const _ of s) void _;
  });
} catch (error) {
  const e = error as NodeJS.ErrnoException;
  console.log("bad input:", e.code, "|", e.message);
}
