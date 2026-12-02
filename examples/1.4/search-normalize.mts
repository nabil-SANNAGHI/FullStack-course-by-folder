// file: examples/1.4/search-normalize.mts
import { codePoints } from "./code-points.mts";

const catalog: readonly string[] = ["Caf\u00E9 mug", "Tea mug"]; // stored as NFC
const typed = "cafe\u0301"; // a keyboard that sends e plus a combining accent

// includes: whether the string contains the other one
const find = (query: string): string[] =>
  catalog.filter((name) => name.toLowerCase().includes(query.toLowerCase()));
console.log(find(typed).length); // symptom: nothing found
console.log(codePoints(typed), "|", codePoints("caf\u00E9")); // diagnosis

// fix: one search key for both sides, normalized to NFC
const key = (text: string): string => text.normalize("NFC").toLowerCase();
const findNormalized = (query: string): string[] =>
  catalog.filter((name) => key(name).includes(key(query)));
console.log(findNormalized(typed).length);
