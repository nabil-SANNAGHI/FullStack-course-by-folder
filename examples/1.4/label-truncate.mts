// file: examples/1.4/label-truncate.mts
import { codePoints, graphemes } from "./code-points.mts";

// Acme's label printer fits 20 characters as a reader counts them: 20 graphemes
const LABEL_MAX = 20;

// Keeps at most max graphemes, so no emoji or accented letter is cut in half
function truncateGraphemes(text: string, max: number): string {
  return graphemes(text).slice(0, max).join("");
}

// U+00EB e with diaeresis; U+1F381 gift
const label = "Gift for Zo\u00EB, love \u{1F381}";
const cut = label.slice(0, LABEL_MAX); // the bug: slice counts code units
// isWellFormed is false when a string holds half of a surrogate pair
console.log(label.length, cut.length, cut.isWellFormed(), JSON.stringify(cut.slice(-3)));
try {
  encodeURIComponent(cut); // escapes text for a URL, as the label service's client does
} catch (error) {
  console.log(String(error));
}

const fixed = truncateGraphemes(label, LABEL_MAX);
console.log(fixed.length, graphemes(fixed).length, encodeURIComponent(fixed));
const family = "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}";
const longer = truncateGraphemes(label + family, LABEL_MAX + 1); // whole family or none
console.log(longer.length, codePoints(longer.slice(-8)));
