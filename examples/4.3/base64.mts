// file: examples/4.3/base64.mts
const bytes = Buffer.from([0xfb, 0xff, 0xfe, 0x01]);
console.log("hex      :", bytes.toString("hex"));
console.log("base64   :", bytes.toString("base64"));
console.log("base64url:", bytes.toString("base64url"));

for (const word of ["a", "ab", "abc"]) {
  const b = Buffer.from(word);
  console.log(word.padEnd(3), b.toString("base64"), b.toString("base64url"));
}

const hex = (b: Buffer): string => b.toString("hex") || "(empty)";
console.log("url form, base64 decoder :", hex(Buffer.from("-__-AQ", "base64")));
console.log("std form, base64url decoder:", hex(Buffer.from("+//+AQ==", "base64url")));
console.log("abc as hex :", hex(Buffer.from("abc", "hex")));
console.log("zz12 as hex:", hex(Buffer.from("zz12", "hex")));
console.log("!!!! as base64:", Buffer.from("!!!!", "base64").length, "bytes");
console.log("with spaces:", Buffer.from("aGVs bG8=\n", "base64").toString());

const u8 = Uint8Array as unknown as Record<string, unknown>;
const proto = Uint8Array.prototype as unknown as Record<string, unknown>;
console.log("typeof:", typeof proto["toBase64"], typeof proto["toHex"],
  typeof u8["fromBase64"]);
