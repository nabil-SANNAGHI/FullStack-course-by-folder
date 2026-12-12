// file: examples/3.9/exercises/ex-sizes.test.mts
// T=examples/3.9/exercises
// Your file:  node --import tsx --test $T/ex-sizes.test.mts
// Solution:   SOLUTION=1 node --import tsx --test $T/ex-sizes.test.mts
// Needs `npm install` in examples/3.9/image-app (the test renders next/image).
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";

const target = process.env["SOLUTION"] === "1" ? "../solutions" : ".";
const { gridSizes } = (await import(
  `${target}/ex-sizes.mts`
)) as typeof import("./ex-sizes.mts");

// Resolve react and next from the fixture that has them installed.
const require = createRequire(new URL("../image-app/", import.meta.url));
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const Image = require("next/image").default;

function srcSetWidths(sizes: string): number[] {
  const props = { src: "/products/tea-01.jpg", alt: "x", fill: true, sizes };
  const html: string = renderToStaticMarkup(React.createElement(Image, props));
  const srcSet = /srcSet="([^"]*)"/.exec(html)?.[1] ?? "";
  return [...srcSet.matchAll(/&amp;w=(\d+)/g)].map((m) => Number(m[1]));
}

test("three columns: a third of the viewport above 768px", () => {
  assert.match(gridSizes(3), /\(max-width: 768px\) 100vw, 3[0-9]vw$/);
});

test("the three-column srcset starts at 256, not at 640", () => {
  assert.equal(Math.min(...srcSetWidths(gridSizes(3))), 256);
});

test("two columns: half the viewport above 768px", () => {
  assert.match(gridSizes(2), /\(max-width: 768px\) 100vw, 50vw$/);
});

test("one column is simply the whole viewport", () => {
  assert.equal(gridSizes(1), "100vw");
});

test("phones still get the full-width candidates", () => {
  assert.ok(srcSetWidths(gridSizes(3)).includes(750));
  assert.ok(gridSizes(3).startsWith("(max-width: 768px) 100vw"));
});
