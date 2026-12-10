// file: examples/1.12/legacy/use-rates.mts
import { isRegion, rateBps } from "./rates.mjs";

const input: string = process.argv[2] ?? "FR";
if (isRegion(input)) {
  console.log(input, rateBps(input));
}
// rateBps(input) outside the if would be TS2345: a string is not a Region.
