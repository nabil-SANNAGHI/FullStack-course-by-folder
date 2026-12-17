// file: examples/3.10/variants/less-js/make-data.mjs
// Section 3.10.9: writes src/lab/heavyData.ts, an array of 12,000 distinct strings
// (about 150 KB), the stand-in for a heavy library. Usage: node make-data.mjs <out>
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const out = process.argv[2];
const words = Array.from({ length: 12000 }, (_, i) =>
  `w${i}-${(i * 7919).toString(36)}`,
);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, `export const words: string[] = ${JSON.stringify(words)};\n`);
console.log(`${out}: ${words.length} strings`);
