// file: examples/2.11/quiz/q3-contrast.ts
import { contrastRatio } from "../contrast.ts";

// [name, foreground, background, minimum]
const pairs: [string, string, string, number][] = [
  ["muted text #9ca3af on #ffffff", "#9ca3af", "#ffffff", 4.5],
  ["focus ring #2563eb on #111827", "#2563eb", "#111827", 3],
];
for (const [name, fg, bg, min] of pairs) {
  const ratio = contrastRatio(fg, bg);
  console.log(`${name}: ${ratio.toFixed(1)}:1 ${ratio >= min ? "PASS" : "FAIL"}`);
}
