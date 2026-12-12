// file: examples/3.9/exercises/ex-jsonld.test.mts
// T=examples/3.9/exercises
// Your file:  node --import tsx --test $T/ex-jsonld.test.mts
// Solution:   SOLUTION=1 node --import tsx --test $T/ex-jsonld.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";

const target = process.env["SOLUTION"] === "1" ? "../solutions" : ".";
const { jsonLdString } = (await import(
  `${target}/ex-jsonld.mts`
)) as typeof import("./ex-jsonld.mts");

const names = [
  "Green tea",
  "Tea</script><script>alert(1)</script>",
  "Tea</SCRIPT >",
  "Tea<!--",
  "a < b && c > d",
];

test("an ordinary name is unchanged after a round trip", () => {
  const json = jsonLdString({ name: "Green tea" });
  assert.deepEqual(JSON.parse(json), { name: "Green tea" });
});

test("no name can put a < into the output", () => {
  for (const name of names) assert.ok(!jsonLdString({ name }).includes("<"), name);
});

test("whatever the name, the parsed data is exactly the input", () => {
  for (const name of names) {
    assert.deepEqual(JSON.parse(jsonLdString({ name, nested: { name } })), {
      name,
      nested: { name },
    });
  }
});

test("a script tag cannot be closed by the output", () => {
  const html = `<script>${jsonLdString({ name: names[1] })}</script>`;
  assert.equal(html.toLowerCase().split("</script").length, 2);
});
