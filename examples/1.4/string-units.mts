// file: examples/1.4/string-units.mts
import { codePoints, graphemes } from "./code-points.mts";

// "\u{...}" writes any code point by its hex number; "\uXXXX" takes exactly 4 digits
const samples = [
  ["thumbs", "\u{1F44D}"], // one code point above U+FFFF
  ["family", "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}"], // man, ZWJ, woman, ZWJ, girl
  ["flag", "\u{1F1EF}\u{1F1F5}"], // regional indicators J and P: the flag of Japan
  ["cafe NFC", "caf\u00E9"], // U+00E9 is the single code point for e with an accent
  ["cafe NFD", "cafe\u0301"], // e followed by U+0301, a combining acute accent
];
console.log("text" + " ".repeat(7) + "units points graphemes"); // repeat: 7 spaces
for (const [name = "", text = ""] of samples) {
  const units = String(text.length).padStart(6); // length counts code units
  const points = String([...text].length).padStart(7); // spread splits by code point
  const seen = String(graphemes(text).length).padStart(10);
  console.log(name.padEnd(10) + units + points + seen);
  console.log("  " + codePoints(text));
}
const thumbs = "\u{1F44D}";
// charCodeAt reads one code unit; codePointAt reads a whole code point
console.log(thumbs.charCodeAt(0).toString(16), thumbs.charCodeAt(1).toString(16));
const point = (thumbs.codePointAt(0) ?? 0).toString(16); // undefined past the end
console.log(point, JSON.stringify(thumbs.slice(0, 1))); // stringify escapes the half
