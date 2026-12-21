// file: examples/4.3/encodings.mts
import { isUtf8 } from "node:buffer";

const hex = (b: Uint8Array): string => Buffer.from(b).toString("hex");
const text = "caf\u00e9 \u20ac \u{1F44D}";

console.log("units:", text.length, "| code points:", [...text].length);
console.log("utf8   :", Buffer.byteLength(text), hex(Buffer.from(text, "utf8")));
const u16 = Buffer.from(text, "utf16le");
console.log("utf16le:", Buffer.byteLength(text, "utf16le"), hex(u16));
console.log("latin1 :", hex(Buffer.from(text, "latin1")));
console.log("ascii  :", hex(Buffer.from(text, "ascii")));
console.log("TextEncoder:", new TextEncoder().encode(text).length);

const dest = new Uint8Array(6);
const r = new TextEncoder().encodeInto("caf\u00e9 \u20ac", dest);
console.log("encodeInto 6 bytes:", r.read, r.written, hex(dest));

const e9 = Buffer.from([0xe9, 0x41]);
const [asAscii, asLatin1] = [e9.toString("ascii"), e9.toString("latin1")];
console.log("e9 41 as ascii:", asAscii, "| as latin1:", asLatin1);

const bad = Buffer.from([0x61, 0xff, 0x62, 0xe2, 0x82, 0x63]);
const fixed = bad.toString();
const points = [...fixed].map((c) => c.codePointAt(0)?.toString(16));
console.log("invalid:", isUtf8(bad), points);
console.log("re-encoded:", hex(Buffer.from(fixed)), "| original:", hex(bad));
try {
  new TextDecoder("utf-8", { fatal: true }).decode(bad);
} catch (e) {
  console.log("fatal:", (e as NodeJS.ErrnoException).code, (e as Error).message);
}

const bom = Buffer.from([0xef, 0xbb, 0xbf, 0x41]);
const keep = new TextDecoder("utf-8", { ignoreBOM: true }).decode(bom);
console.log("BOM default:", [...new TextDecoder().decode(bom)].length,
  "| ignoreBOM:", [...keep].length, "| toString:", [...bom.toString()].length);
console.log("label latin1 ->", new TextDecoder("latin1").encoding);
const high = Buffer.from([0x80, 0x9f, 0xe9]);
const points16 = (t: string): string =>
  [...t].map((c) => "U+" + (c.codePointAt(0) ?? 0).toString(16)).join(" ");
console.log("80 9f e9 | Buffer latin1:", points16(high.toString("latin1")),
  "| TextDecoder latin1:", points16(new TextDecoder("latin1").decode(high)));

const name = "Zo\u00eb";
const utf8Bytes = Buffer.from(name, "utf8");
console.log("Zoe bytes:", hex(utf8Bytes), "as latin1:", utf8Bytes.toString("latin1"));
const old = Buffer.from(name, "latin1");
console.log("latin1 bytes:", hex(old), "as utf8:", JSON.stringify(old.toString()));
