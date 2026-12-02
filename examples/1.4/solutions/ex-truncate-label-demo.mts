// file: examples/1.4/solutions/ex-truncate-label-demo.mts
import { codePoints, truncateLabel } from "./ex-truncate-label.mts";

const family = "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}"; // man ZWJ woman ZWJ girl
const label = `Gift ${family} set`;
const cut = truncateLabel(label, 7);
console.log(label.length, cut.length, codePoints(cut.slice(5))); // after "Gift "
console.log(truncateLabel("Mug", 7));
