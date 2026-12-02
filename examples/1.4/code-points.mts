// file: examples/1.4/code-points.mts
// Each code point of text as U+XXXX, so emoji and invisible characters show in print.
export function codePoints(text: string): string {
  // [...text] splits a string by code points (Chapter 1.5 explains why spread works
  // on strings); toString(16) writes a number in hexadecimal
  return [...text]
    .map((char) => (char.codePointAt(0) ?? 0).toString(16).toUpperCase())
    .map((hex) => "U+" + hex.padStart(4, "0"))
    .join(" ");
}

// The graphemes of text: what a reader sees as characters
const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
export function graphemes(text: string): string[] {
  const result: string[] = [];
  // segment returns something for...of can loop over (an iterable, Chapter 1.5);
  // each item's segment property holds one grapheme as a string
  for (const { segment } of segmenter.segment(text)) result.push(segment);
  return result;
}
