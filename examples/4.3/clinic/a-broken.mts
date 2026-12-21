// file: examples/4.3/clinic/a-broken.mts (case a: toString on every chunk)
const body = Buffer.from("total: \u20ac5");
const chunks = [body.subarray(0, 8), body.subarray(8)];

let text = "";
for (const chunk of chunks) text += chunk.toString();

console.log(JSON.stringify(text), "length", text.length);
console.log("U+FFFD count:", [...text].filter((c) => c === "\ufffd").length);
