// file: examples/1.4/clinic-nbsp.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";

const eur = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });

test("broken: the expected text was typed with an ordinary space", () => {
  assert.equal(eur.format(1234.56), "1.234,56 \u20AC");
});

test("fix 1: write the invisible character as an escape", () => {
  assert.equal(eur.format(1234.56), "1.234,56\u00A0\u20AC");
});

test("fix 2: assert on the pieces, not the spacing", () => {
  const types = eur.formatToParts(1234.56).map((part) => part.type);
  assert.deepEqual(types, [
    "integer", "group", "integer", "decimal", "fraction", "literal", "currency",
  ]);
});
