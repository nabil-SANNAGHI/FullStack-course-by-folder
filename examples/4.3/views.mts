// file: examples/4.3/views.mts
// Bytes in JavaScript: one ArrayBuffer, several views, and what shares or copies.
const ab = new ArrayBuffer(8);
const u8 = new Uint8Array(ab);
u8.set([99, 2, 3, 4, 5, 6, 7, 8]);
const i32 = new Int32Array(ab);
const f64 = new Float64Array(2);
console.log("ArrayBuffer byteLength:", ab.byteLength);
console.log("Uint8Array:", u8.length, u8.byteLength, u8.byteOffset, u8.buffer === ab);
console.log("Int32Array:", i32.length, i32.byteLength, Int32Array.BYTES_PER_ELEMENT);
console.log("Float64Array:", f64.length, f64.byteLength, Float64Array.BYTES_PER_ELEMENT);
console.log("i32[0] in hex:", i32[0]?.toString(16), "(bytes 99,2,3,4)");

function attempt(label: string, make: () => unknown): void {
  try {
    make();
  } catch (e) {
    console.log(label, "->", (e as Error).name + ":", (e as Error).message);
  }
}
attempt("Int32Array(7 bytes)", () => new Int32Array(new ArrayBuffer(7)));
attempt("Int32Array(ab, 1)", () => new Int32Array(ab, 1));

const shared = Buffer.from(ab);
const copied = Buffer.from("abc");
const fromU8 = Buffer.from(u8);
const viaOffset = Buffer.from(u8.buffer, u8.byteOffset, u8.length);
shared[0] = 11;
console.log("Buffer.from(ab) shares:", shared.buffer === ab, "| u8[0] =", u8[0]);
console.log("Buffer.from(string) own block:", copied.buffer === ab);
fromU8[1] = 77;
console.log("Buffer.from(u8) copies:", fromU8.buffer !== ab, "| u8[1] =", u8[1]);
viaOffset[2] = 33;
console.log("Buffer.from(buffer, offset, length) shares:", u8[2]);

const sub = shared.subarray(2, 5);
const old = shared.slice(3, 6);
const plain = u8.slice(0, 3);
sub[0] = 200;
old[0] = 201;
plain[0] = 1;
console.log("subarray:", sub.byteOffset, sub.length, sub.buffer === ab, "u8[2] =", u8[2]);
console.log("Buffer#slice shares: u8[3] =", u8[3]);
console.log("Uint8Array#slice copies: u8[0] =", u8[0], "| plain[0] =", plain[0]);

console.log("instanceof Uint8Array:", shared instanceof Uint8Array);
console.log("isBuffer(Uint8Array):", Buffer.isBuffer(new Uint8Array(1)));
console.log("isView:", ArrayBuffer.isView(shared), ArrayBuffer.isView(new DataView(ab)));
console.log("wrap:", Uint8Array.of(256 + 7)[0], "clamp:", Uint8ClampedArray.of(300)[0]);
const two = new Uint8Array(2);
two[5] = 1;
console.log("write past end:", two[5]);
console.log("JSON Uint8Array:", JSON.stringify(new Uint8Array([1, 2])));
console.log("JSON Buffer:", JSON.stringify(Buffer.from([1, 2])));
console.log("equals:", Buffer.from("ab").equals(Buffer.from("ab")),
  "| === :", Buffer.from("ab") === Buffer.from("ab"));
