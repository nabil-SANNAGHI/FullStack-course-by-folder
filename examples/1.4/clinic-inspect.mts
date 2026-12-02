// file: examples/1.4/clinic-inspect.mts
import { codePoints } from "./code-points.mts";

const suspects: unknown[] = ["10", 10, -0, null];
for (const value of suspects) {
  // String hides the difference between "10" and 10; JSON.stringify shows quotes
  console.log(typeof value, String(value), JSON.stringify(value), Object.is(value, -0));
}

console.log((0.1 + 0.2).toFixed(20)); // the double's digits beyond what log prints
console.log(codePoints("1.234,56\u00A0\u20AC")); // invisible characters become visible

const placed = Temporal.Instant.from("2026-11-01T06:30:00Z");
console.log(placed, placed.toString()); // log shows an empty shell; toString the value

// when output differs between machines: the zone and the Intl and tz data versions;
// process.env holds environment variables, process.versions the bundled versions
console.log(Intl.DateTimeFormat().resolvedOptions().timeZone, process.env.TZ);
const { icu, cldr, tz } = process.versions;
console.log({ icu, cldr, tz });
