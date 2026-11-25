// file: acme-orders/web/src/store/preferencesStore.test.ts
import "../../test/dom.ts"; // first: localStorage must exist when the store is created
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { usePreferences } from "./preferencesStore.ts";

const key = "acme-orders:preferences:v1";
const view = () => {
  const { compactLines, showTaxBreakdown } = usePreferences.getState();
  return { compactLines, showTaxBreakdown };
};

// A module-level store outlives each test: reset it (which saves), then clear storage.
beforeEach(() => {
  usePreferences.setState(usePreferences.getInitialState(), true);
  localStorage.clear();
});

test("both options start off, and nothing is saved before a change", () => {
  assert.deepEqual(view(), { compactLines: false, showTaxBreakdown: false });
  assert.equal(localStorage.length, 0);
});

test("a toggle is saved under one device-wide key and comes back", async () => {
  usePreferences.getState().toggleCompactLines();
  const saved = localStorage.getItem(key);
  assert.deepEqual(JSON.parse(saved ?? "null"), {
    state: { compactLines: true, showTaxBreakdown: false },
    version: 0,
  });
  assert.equal(localStorage.length, 1); // no tenant in the key: one for the device
  usePreferences.setState(usePreferences.getInitialState(), true); // as after a reload
  localStorage.setItem(key, saved ?? "");
  await usePreferences.persist.rehydrate();
  assert.deepEqual(view(), { compactLines: true, showTaxBreakdown: false });
});

test("saved preferences of the wrong shape are ignored", async () => {
  const tampered = { state: { compactLines: "yes", showTaxBreakdown: true }, version: 0 };
  localStorage.setItem(key, JSON.stringify(tampered));
  await usePreferences.persist.rehydrate();
  assert.deepEqual(view(), { compactLines: false, showTaxBreakdown: false });
});
