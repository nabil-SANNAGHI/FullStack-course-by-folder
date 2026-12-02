// file: examples/1.4/string-what-ifs.mts
import { codePoints, graphemes } from "./code-points.mts";

const cut = "Gift \u{1F381}".slice(0, 6); // keeps half of the gift's surrogate pair
// toWellFormed replaces each lone surrogate with U+FFFD, the replacement character
console.log(codePoints(cut.toWellFormed()), cut.toWellFormed() === cut);

const family = "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}";
console.log([...family].length, graphemes(family).length); // code points vs graphemes
console.log(codePoints([...family].slice(0, 2).join(""))); // a cut by code points

const words = new Intl.Segmenter("en", { granularity: "word" });
const found: string[] = [];
for (const part of words.segment("Hello, world!")) {
  if (part.isWordLike) found.push(part.segment); // isWordLike skips spaces, commas
}
console.log(found);
