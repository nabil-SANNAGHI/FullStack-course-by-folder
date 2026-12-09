// file: examples/1.10/solutions/ex-currency-code.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { addPrice, currencyCode } from "./ex-currency-code.mts";
import type { CurrencyCode, Price } from "./ex-currency-code.mts";

type OrderId = string & { readonly __brand: "OrderId" };
const eur = currencyCode("EUR");
const usd = currencyCode("USD");

test("only three uppercase letters make a code", () => {
  for (const raw of ["eur", "EU", "EURO", "E1R", ""]) {
    assert.throws(() => currencyCode(raw), RangeError);
  }
});

test("prices in one currency add up", () => {
  const sum = addPrice({ minor: 100, currency: eur }, { minor: 250, currency: eur });
  assert.deepEqual(sum, { minor: 350, currency: eur });
});

test("mixed currencies are refused", () => {
  const euros: Price = { minor: 100, currency: eur };
  assert.throws(() => addPrice(euros, { minor: 100, currency: usd }), RangeError);
});

test("type tests: the compiler refuses what the brand excludes", () => {
  // @ts-expect-error a plain string literal is not a CurrencyCode
  const plain: CurrencyCode = "EUR";
  const rival = "o-1" as OrderId;
  // @ts-expect-error an OrderId is not a CurrencyCode
  const wrong: CurrencyCode = rival;
  // @ts-expect-error the currency field wants a branded code
  const price: Price = { minor: 1, currency: "EUR" };
  const okay: string = eur; // a brand is still a string
  assert.equal(typeof okay, "string");
  assert.equal([plain, wrong, price].length, 3);
});
