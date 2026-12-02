// file: examples/1.4/solutions/ex-truncate-label.mts
// Solution to "Independent: label cut" (Section 1.4.10). Exports only; the demo is in
// ex-truncate-label-demo.mts.
const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
const ELLIPSIS = "\u2026"; // the single character "..." (horizontal ellipsis)

// At most maxGraphemes visible characters; the ellipsis counts as one of them
export function truncateLabel(text: string, maxGraphemes: number): string {
  if (!Number.isSafeInteger(maxGraphemes) || maxGraphemes < 1) {
    throw new RangeError(`bad maximum: ${maxGraphemes}`);
  }
  const parts: string[] = [];
  // segment returns something for...of can loop over (an iterable, Chapter 1.5)
  for (const { segment } of segmenter.segment(text)) parts.push(segment);
  if (parts.length <= maxGraphemes) return text;
  return parts.slice(0, maxGraphemes - 1).join("") + ELLIPSIS; // whole graphemes only
}

// Each code point of text as U+XXXX (copied from Section 1.4.6)
export function codePoints(text: string): string {
  return [...text]
    .map((char) => (char.codePointAt(0) ?? 0).toString(16).toUpperCase())
    .map((hex) => "U+" + hex.padStart(4, "0"))
    .join(" ");
}
