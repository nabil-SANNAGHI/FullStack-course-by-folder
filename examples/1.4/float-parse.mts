// file: examples/1.4/float-parse.mts
import { parseMinor } from "./money-parse.mts";

const text = "19.99"; // a price typed into a form arrives as text
const cents = Math.trunc(Number.parseFloat(text) * 100); // trunc drops the fraction
console.log(cents); // symptom: one cent short
console.log(Number.parseFloat(text) * 100); // diagnosis: the product is below 1999
console.log(parseMinor(text, "USD")); // fix: read the digits, never a double
