// file: examples/3.9/i18n-app/src/i18n/messages.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import en from "./en.json" with { type: "json" };
import ja from "./ja.json" with { type: "json" };
import { pickLocale, t } from "./messages.ts";

test("t returns the catalogue string for the locale", () => {
  assert.equal(t("en", "add"), "Add to cart");
  assert.equal(t("ja", "add"), "カートに入れる");
});

test("en and ja have the same keys", () => {
  assert.deepEqual(Object.keys(ja).sort(), Object.keys(en).sort());
});

test("pickLocale reads Accept-Language", () => {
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
    console.log(JSON.stringify(header), "->", pickLocale(header));
    assert.equal(pickLocale(header), expected);
  }
});
