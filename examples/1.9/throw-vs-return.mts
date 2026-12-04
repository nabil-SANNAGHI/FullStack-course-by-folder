// file: examples/1.9/throw-vs-return.mts
import { measure } from "./measure.mts";

// A Result type (Section 1.7.4): the | reads "either shape" (Chapter 1.10).
type Parsed = { readonly ok: true; readonly cents: number } | { readonly ok: false };

// Version 1: invalid input throws; the caller catches (Section 1.7.2).
function parseOrThrow(text: string): number {
  const cents = Number(text);
  if (!Number.isInteger(cents)) throw new Error(`not whole cents: ${text}`);
  return cents;
}

// Version 2: invalid input returns a result object (Section 1.7.4).
function parseResult(text: string): Parsed {
  const cents = Number(text);
  return Number.isInteger(cents) ? { ok: true, cents } : { ok: false };
}

const inputs: string[] = [];
for (let i = 0; i < 10_000; i += 1) inputs.push("12.5"); // every input is invalid

function withThrow(): number {
  let failures = 0;
  for (const text of inputs) {
    try {
      parseOrThrow(text);
    } catch {
      failures += 1; // each Error records a stack trace
    }
  }
  return failures;
}

function withResult(): number {
  let failures = 0;
  for (const text of inputs) if (!parseResult(text).ok) failures += 1;
  return failures;
}

const options = { warmup: 10, samples: 15 };
const throwMs = measure(withThrow, options);
const resultMs = measure(withResult, options);
console.log("throwing at least 5x slower:", throwMs >= 5 * resultMs);
if (process.argv.includes("--times")) {
  console.log(`throw: ${throwMs.toFixed(3)} ms, result: ${resultMs.toFixed(3)} ms`);
}
