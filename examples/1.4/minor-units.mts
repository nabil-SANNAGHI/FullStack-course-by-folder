// file: examples/1.4/minor-units.mts
import { minorDigits, parseMinor } from "./money-parse.mts";

console.log(["USD", "JPY", "BHD", "HUF"].map((c) => `${c}:${minorDigits(c)}`).join(" "));
const inputs = [
  ["19.99", "USD"],
  ["-0.5", "BHD"],
  ["1234", "JPY"],
  ["1.234", "USD"],
  ["19,99", "EUR"],
];
for (const [text = "", currency = ""] of inputs) {
  try {
    console.log(text, currency, parseMinor(text, currency));
  } catch (error) {
    console.log(text, currency, String(error));
  }
}
