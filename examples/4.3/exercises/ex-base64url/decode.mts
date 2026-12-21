// file: examples/4.3/exercises/ex-base64url/decode.mts
// Decodes a pagination cursor and a copy of it with one character changed (4.3.4).
const cursor = "-__-AQ";
const changed = "-_9-AQ"; // third character: "_" became "9"

for (const [name, text] of [["original", cursor], ["changed", changed]] as const) {
  console.log(`${name}: ${Buffer.from(text, "base64url").toString("hex")}`);
}
