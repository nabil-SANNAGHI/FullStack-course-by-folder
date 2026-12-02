// file: examples/1.6/clinic-never-settles.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";

// the same callback API and broken rateOf as examples/1.6/clinic-never-settles.mts
function lookupRate(currency: string, done: (rate: number | undefined) => void): void {
  const rates = new Map([["USD", 1]]);
  setTimeout(() => done(rates.get(currency)), 10);
}

function rateOf(currency: string): Promise<number> {
  return new Promise<number>((resolve) => {
    lookupRate(currency, (rate) => {
      if (rate !== undefined) resolve(rate);
    });
  });
}

// fix: every branch settles the promise
function fixedRateOf(currency: string): Promise<number> {
  return new Promise<number>((resolve, reject) => {
    lookupRate(currency, (rate) => {
      if (rate !== undefined) resolve(rate);
      else reject(new Error(`no rate for ${currency}`));
    });
  });
}

test("broken: an unknown currency rejects", async () => {
  await assert.rejects(rateOf("EUR"), { message: "no rate for EUR" });
});

test("fixed: an unknown currency rejects", async () => {
  await assert.rejects(fixedRateOf("EUR"), { message: "no rate for EUR" });
});
