// file: examples/2.11/contrast.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { contrastRatio, relativeLuminance } from "./contrast.ts";

test("black and white are the extremes of luminance", () => {
  assert.equal(relativeLuminance("#000000"), 0);
  assert.equal(relativeLuminance("#ffffff"), 1);
});

test("black on white is 21:1, in either order", () => {
  assert.equal(contrastRatio("#000000", "#ffffff"), 21);
  assert.equal(contrastRatio("#ffffff", "#000000"), 21);
});

test("a colour on itself is 1:1", () => {
  assert.equal(contrastRatio("#1d4ed8", "#1d4ed8"), 1);
});

test("#767676 on white passes 4.5:1; #777777 does not", () => {
  const pass = contrastRatio("#767676", "#ffffff");
  const fail = contrastRatio("#777777", "#ffffff");
  console.log(`#767676 ${pass.toFixed(4)}, #777777 ${fail.toFixed(4)}`);
  assert.ok(pass >= 4.5);
  assert.ok(fail < 4.5); // rounded to one decimal it would read 4.5
});
