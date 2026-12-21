// file: examples/4.3/split-chars.mts
import { StringDecoder } from "node:string_decoder";

const euro = Buffer.from("\u20ac");
const chunks = [euro.subarray(0, 1), euro.subarray(1)];

const naive = chunks.map((c) => c.toString()).join("");
console.log("per-chunk toString:", [...naive].map((c) => c.codePointAt(0)?.toString(16)));

const sd = new StringDecoder("utf8");
console.log("StringDecoder:", chunks.map((c) => JSON.stringify(sd.write(c))), sd.end());

const td = new TextDecoder("utf-8");
const streamed = chunks.map((c) => td.decode(c, { stream: true })).join("") + td.decode();
console.log("TextDecoder stream:", streamed);
console.log("concat first:", Buffer.concat(chunks).toString());

const half = new StringDecoder("utf8");
half.write(Buffer.from([0xe2, 0x82]));
console.log("end() with half a character:", half.end().codePointAt(0)?.toString(16));

const all = Buffer.from("\u20ac".repeat(1000));
let naiveText = "";
const good = new StringDecoder("utf8");
let goodText = "";
for (let i = 0; i < all.length; i += 4) {
  const piece = all.subarray(i, i + 4);
  naiveText += piece.toString();
  goodText += good.write(piece);
}
goodText += good.end();
const bad = [...naiveText].filter((c) => c === "\ufffd").length;
console.log("bytes:", all.length, "| naive length:", naiveText.length, "U+FFFD:", bad);
console.log("StringDecoder length:", goodText.length);
console.log("equal to concat:", goodText === all.toString());
