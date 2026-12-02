// file: examples/1.4/string-compare.mts
import { codePoints } from "./code-points.mts";

const nfc: string = "caf\u00E9"; // composed: one code point for the accented e
const nfd: string = "cafe\u0301"; // decomposed: e plus a combining accent
console.log(nfc === nfd, nfc.normalize("NFC") === nfd.normalize("NFC"));
console.log(codePoints(nfd.normalize("NFC")), "|", codePoints(nfc.normalize("NFD")));
console.log(codePoints("\uFB01".normalize("NFKC"))); // the "fi" ligature folds to f, i

// TextEncoder turns text into UTF-8 bytes; length counts the bytes
const utf8 = new TextEncoder();
const bytes = [nfc, nfd, "\u{1F44D}"].map((text) => utf8.encode(text).length);
console.log(bytes, Buffer.byteLength(nfd)); // Buffer: Node.js's byte array (UTF-8)

// < compares code units: "B" is 66, "a" is 97, U+00E9 is 233
console.log("B" < "a", "\u00E9clair" < "zebra");
// localeCompare returns a negative number, 0 or a positive number
console.log("B".localeCompare("a", "en"), "\u00E9clair".localeCompare("zebra", "en"));
const collator = new Intl.Collator("de", { sensitivity: "base" }); // ignore accents, case
console.log(collator.compare("a", "\u00E4"), collator.compare("Zoe", "zo\u00EB"));
console.log(codePoints("I".toLowerCase()), codePoints("I".toLocaleLowerCase("tr")));
