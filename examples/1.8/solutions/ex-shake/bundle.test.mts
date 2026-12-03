// file: examples/1.8/solutions/ex-shake/bundle.test.mts
// Builds the bundle in memory with Vite's build() function and checks its text.
// The test never imports the bundle: importing it would print the demo's lines.
import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "vite";

async function bundleText(): Promise<string> {
  // root: the folder with vite.config.mts; write: false keeps dist/ off the disk.
  const result = await build({
    root: import.meta.dirname,
    logLevel: "silent",
    build: { write: false },
  });
  const outputs = Array.isArray(result) ? result : [result];
  let text = "";
  for (const item of outputs) {
    if (!("output" in item)) continue; // a watcher (build --watch) has no output
    for (const file of item.output) {
      if (file.type === "chunk") text += file.code; // chunks hold code; assets do not
    }
  }
  return text;
}

test("the bundle keeps formatCents and init, and drops the other helpers", async () => {
  const text = await bundleText();
  assert.match(text, /function formatCents\(/);
  assert.match(text, /function init\(/);
  assert.equal(text.split("formats registered").length - 1, 1); // appears once
  const unused = ["formatPercent", "parseCents", "sumCents", "padOrderId", "slugify"];
  for (const name of unused) {
    assert.equal(text.includes(name), false, `${name} should be shaken out`);
  }
});
