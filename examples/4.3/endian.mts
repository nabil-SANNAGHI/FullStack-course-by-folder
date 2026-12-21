// file: examples/4.3/endian.mts
import { endianness } from "node:os";

const hex = (b: Uint8Array): string => Buffer.from(b).toString("hex");

const buf = Buffer.alloc(8);
buf.writeUInt32BE(0x12345678, 0);
const next = buf.writeUInt32LE(0x12345678, 4);
console.log("host:", endianness(), "| bytes:", hex(buf), "| next offset:", next);
console.log("readUInt32BE(0):", buf.readUInt32BE(0).toString(16));
console.log("readUInt32LE(0):", buf.readUInt32LE(0).toString(16));

const view = new DataView(buf.buffer, buf.byteOffset, buf.length);
console.log("DataView at 0:", view.getUint32(0).toString(16));
console.log("DataView at 4, true:", view.getUint32(4, true).toString(16));
console.log("DataView at 4, no flag:", view.getUint32(4).toString(16));

const u16 = new Uint16Array([1]);
console.log("Uint16Array([1]) bytes:", hex(new Uint8Array(u16.buffer)));

const length = Buffer.alloc(4);
length.writeUInt32BE(232);
console.log("232 as BE:", hex(length), "| read as LE:", length.readUInt32LE(0));

const ff = Buffer.from([0xff, 0xff]);
console.log("ff ff:", ff.readInt16BE(0), ff.readUInt16BE(0));

const big = Buffer.alloc(8);
big.writeBigUInt64BE(2n ** 63n + 5n);
const exact = big.readBigUInt64BE(0);
console.log("bigint:", exact, "| number:", Number(exact));

const attempt = (label: string, fn: () => unknown): void => {
  try {
    fn();
  } catch (error) {
    const e = error as NodeJS.ErrnoException;
    console.log(label, "->", e.code, e.message.slice(e.message.indexOf("It must")));
  }
};
attempt("readUInt32BE(5) of 8", () => buf.readUInt32BE(5));
attempt("write 2 ** 32", () => buf.writeUInt32BE(2 ** 32));
const fraction = Buffer.alloc(4);
fraction.writeUInt32BE(1.5);
const notNumber = Buffer.alloc(4);
notNumber.writeUInt32BE(NaN);
console.log("write 1.5:", hex(fraction), "| write NaN:", hex(notNumber));

const pooled = Buffer.from([0, 0, 0, 1, 0, 0, 0, 2]);
const wrong = new DataView(pooled.buffer, 0, 8).getUint32(0);
const right = new DataView(pooled.buffer, pooled.byteOffset, pooled.length);
console.log("pooled byteOffset > 0:", pooled.byteOffset > 0);
console.log("without byteOffset equals 1:", wrong === 1);
console.log("with byteOffset:", right.getUint32(0), right.getUint32(4));
