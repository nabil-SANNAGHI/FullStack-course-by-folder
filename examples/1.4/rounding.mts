// file: examples/1.4/rounding.mts
import { roundHalfEven } from "./money-round.mts";

interface Mode {
  readonly name: string;
  readonly round: (halves: number) => number; // gets 5 for 2.5: a count of halves
}
const modes: readonly Mode[] = [
  {
    name: "half-up (away from 0)", // Math.sign gives -1, 0 or 1; Math.abs drops it
    round: (h) => Math.sign(h) * Math.round(Math.abs(h) / 2),
  },
  { name: "half-even", round: (h) => roundHalfEven(h, 2) },
  { name: "floor (down)", round: (h) => Math.floor(h / 2) },
  { name: "ceil (up)", round: (h) => Math.ceil(h / 2) },
  { name: "trunc (toward 0)", round: (h) => Math.trunc(h / 2) },
  { name: "Math.round", round: (h) => Math.round(h / 2) },
];
// padEnd and padStart add spaces after or before the text up to a length
const cell = (value: number | string): string => String(value).padStart(6);
console.log("mode".padEnd(22) + cell("2.5") + cell("3.5") + cell("-2.5"));
for (const { name, round } of modes) {
  console.log(name.padEnd(22) + cell(round(5)) + cell(round(7)) + cell(round(-5)));
}
console.log(roundHalfEven(825, 10), roundHalfEven(835, 10), roundHalfEven(-825, 10));
