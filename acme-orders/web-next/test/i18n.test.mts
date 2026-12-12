import assert from "node:assert/strict";
import { test } from "node:test";
import en from "../src/i18n/en.json";
import ja from "../src/i18n/ja.json";
import { isLocale, pickLocale, t } from "../src/i18n/messages";

test("i18n: en and ja have the same keys", () => {
  assert.deepEqual(Object.keys(ja).sort(), Object.keys(en).sort());
});

test("i18n: t returns the catalogue string for the locale", () => {
  assert.equal(t("en", "price"), "Price");
  assert.equal(t("ja", "price"), "価格");
});

test("i18n: only en and ja are locales", () => {
  assert.equal(isLocale("ja"), true);
  assert.equal(isLocale("fr"), false);
  assert.equal(isLocale("JA"), false);
});

test("i18n: Accept-Language picks the best known language", () => {
  const table: Array<[string | null, string]> = [
    ["ja-JP,ja;q=0.9,en;q=0.8", "ja"],
    ["en-US,en;q=0.9", "en"],
    ["fr-FR,fr;q=0.9,ja;q=0.5", "ja"],
    ["fr-FR,fr;q=0.9", "en"],
    ["ja;q=0, en", "en"],
    ["", "en"],
    [null, "en"],
  ];
  for (const [header, expected] of table) {
    assert.equal(pickLocale(undefined, header), expected, String(header));
  }
});

test("i18n: a valid locale cookie beats Accept-Language, a bad one is ignored", () => {
  assert.equal(pickLocale("ja", "en-US,en"), "ja");
  assert.equal(pickLocale("en", "ja"), "en");
  assert.equal(pickLocale("fr", "ja"), "ja");
  assert.equal(pickLocale("<script>", null), "en");
});
