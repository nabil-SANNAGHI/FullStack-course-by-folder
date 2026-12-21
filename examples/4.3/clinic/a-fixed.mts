// file: examples/4.3/clinic/a-fixed.mts (case a: StringDecoder keeps the half)
import { StringDecoder } from "node:string_decoder";

const body = Buffer.from("total: \u20ac5");
const chunks = [body.subarray(0, 8), body.subarray(8)];

const decoder = new StringDecoder("utf8");
let text = "";
for (const chunk of chunks) text += decoder.write(chunk);
text += decoder.end();

console.log(JSON.stringify(text), "length", text.length);
