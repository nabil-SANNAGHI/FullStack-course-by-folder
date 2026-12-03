// file: examples/1.8/shaking-listed/main.mts
// Imports register.mts only to run its body. lib/format.mts copies Section 1.8.6's
// formatCents.
import "./lib/register.mts";
import { formatCents } from "./lib/format.mts";

console.log(formatCents(1250, "EUR"));
