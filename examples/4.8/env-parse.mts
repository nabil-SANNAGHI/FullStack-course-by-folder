// file: examples/4.8/env-parse.mts
// util.parseEnv turns .env text into a plain object and touches nothing else.
import { parseEnv } from "node:util";

const text = [
  "PORT=4000",
  'NAME="acme orders"',
  "# a comment line",
  "export REGION=eu",
  "EMPTY=",
  'NOTE="two\nlines"',
  "SPACED=abc # trailing",
  "TOKEN=abc#def",
  "PORT=5000",
].join("\n");

const parsed = parseEnv(text);
for (const key of Object.keys(parsed).sort()) {
  console.log(key.padEnd(7), JSON.stringify(parsed[key]));
}
console.log("process.env.REGION", JSON.stringify(process.env.REGION));
