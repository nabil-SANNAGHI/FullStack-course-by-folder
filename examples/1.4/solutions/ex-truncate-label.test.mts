// file: examples/1.4/solutions/ex-truncate-label.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { codePoints, truncateLabel } from "./ex-truncate-label.mts";

const gift = "\u{1F381}"; // astral emoji: two code units
const family = "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}"; // ZWJ sequence
const flag = "\u{1F1E9}\u{1F1EA}"; // two regional indicators

// Compare through codePoints, so a failure prints readable U+XXXX lists
function check(text: string, expected: string): void {
  const cut = truncateLabel(text, 3);
  assert.equal(codePoints(cut), codePoints(expected));
  assert.ok(cut.isWellFormed()); // no lone surrogate
}

test("cuts between graphemes and appends an ellipsis", () => {
  check(`ab${gift}cd`, "ab\u2026");
  check(`a${gift}cd`, `a${gift}\u2026`);
  check(`a${family}bc`, `a${family}\u2026`);
  check(`${flag}${flag}xy`, `${flag}${flag}\u2026`);
  check("Ze\u0308ra Mug", "Ze\u0308\u2026"); // the mark stays with its letter
});

test("labels that fit come back unchanged", () => {
  check("Mug", "Mug");
  check("Zoe\u0308", "Zoe\u0308");
});

test("a maximum below 1 throws", () => {
  assert.throws(() => truncateLabel("Mug", 0), RangeError);
});
