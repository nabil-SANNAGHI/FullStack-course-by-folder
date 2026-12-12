// file: examples/3.9/exercises/ex-robots.test.mts
// T=examples/3.9/exercises
// Your file:  node --import tsx --test $T/ex-robots.test.mts
// Solution:   SOLUTION=1 node --import tsx --test $T/ex-robots.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";

const target = process.env["SOLUTION"] === "1" ? "../solutions" : ".";
const { robotsRules } = (await import(
  `${target}/ex-robots.mts`
)) as typeof import("./ex-robots.mts");

test("everything is allowed except the guarded paths", () => {
  const { rules } = robotsRules("https://shop.example.com");
  assert.equal(rules.userAgent, "*");
  assert.equal(rules.allow, "/");
  assert.deepEqual(rules.disallow, ["/backoffice", "/staff", "/api"]);
});

test("the sitemap is an absolute URL", () => {
  assert.equal(
    robotsRules("https://shop.example.com").sitemap,
    "https://shop.example.com/sitemap.xml",
  );
});

test("a trailing slash on the origin does not double the slash", () => {
  assert.equal(
    robotsRules("https://shop.example.com/").sitemap,
    "https://shop.example.com/sitemap.xml",
  );
});
