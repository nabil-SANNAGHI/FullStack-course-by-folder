// file: examples/4.3/pool.mts
import { constants } from "node:buffer";

const show = (label: string, b: Buffer): void => {
  console.log(label, "offset > 0:", b.byteOffset > 0, "| buffer.byteLength:",
    b.buffer.byteLength, "| length:", b.length);
};

console.log("poolSize:", Buffer.poolSize, "| half:", Buffer.poolSize >>> 1);
show("alloc(10)          ", Buffer.alloc(10));
show("allocUnsafe(10)    ", Buffer.allocUnsafe(10));
show("allocUnsafeSlow(10)", Buffer.allocUnsafeSlow(10));
show("from([1, 2, 3])    ", Buffer.from([1, 2, 3]));
show("from(5000 chars)   ", Buffer.from("x".repeat(5000)));
show("allocUnsafe(half-1)", Buffer.allocUnsafe((Buffer.poolSize >>> 1) - 1));
show("allocUnsafe(half)  ", Buffer.allocUnsafe(Buffer.poolSize >>> 1));
show("allocUnsafe(pool)  ", Buffer.allocUnsafe(Buffer.poolSize));

const a = Buffer.allocUnsafe(10);
const b = Buffer.allocUnsafe(10);
console.log("same ArrayBuffer:", a.buffer === b.buffer,
  "| offsets differ by:", b.byteOffset - a.byteOffset);

const slabs = new Set<ArrayBuffer>();
for (let i = 0; i < 1000; i++) slabs.add(Buffer.from("x").buffer as ArrayBuffer);
console.log("1000 x Buffer.from('x'): distinct ArrayBuffers:", slabs.size);

const keep = Buffer.from("order-1").subarray(0, 1);
console.log("1-byte subarray keeps buffer.byteLength:", keep.buffer.byteLength);

const copies: [string, Uint8Array][] = [
  ["Buffer.from(keep)         ", Buffer.from(keep)],
  ["Buffer.allocUnsafeSlow+set", Buffer.allocUnsafeSlow(1)],
  ["new Uint8Array(keep)      ", new Uint8Array(keep)],
];
copies[1]?.[1].set(keep);
for (const [label, copy] of copies) {
  console.log("copy by", label, "-> buffer.byteLength:", copy.buffer.byteLength);
}

console.log("MAX_LENGTH:", constants.MAX_LENGTH,
  "| MAX_STRING_LENGTH:", constants.MAX_STRING_LENGTH);
console.log("alloc(4, 0x41):", Buffer.alloc(4, 0x41).toString("hex"),
  "| alloc(5, 'ab'):", Buffer.alloc(5, "ab").toString("hex"));
