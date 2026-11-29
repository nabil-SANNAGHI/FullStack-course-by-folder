import { test } from "node:test";
import assert from "node:assert/strict";
import type { Element, Root } from "hast";
import { visit } from "unist-util-visit";
import { toString as hastToString } from "hast-util-to-string";
import { preprocess } from "./preprocess.ts";
import { processMarkdown } from "./pipeline.ts";
import type { ResolveRef } from "./book-plugins.ts";

const resolve: ResolveRef = (kind, id) => {
  if (kind === "Section" && id === "2.1.4") return { href: "/book/2.1/04-props/", label: "x" };
  if (kind === "Section" && id === "2.1.6") return { href: "/book/2.1/06-pure/", label: "x" };
  if (kind === "Section" && id === "3.1.1") return { pending: "not yet" };
  if (kind === "Figure" && id === "2.1.1") return { href: "/book/2.1/05/#figure-2-1-1", label: "f" };
  return null;
};

function find(tree: Root | Element, test: (el: Element) => boolean) {
  const found: Element[] = [];
  visit(tree, "element", (el: Element) => {
    if (test(el)) found.push(el);
  });
  return found;
}

test("callout markers inside code fences are left alone", () => {
  const src = "::: tip\nA\n:::\n\n```text\n::: tip\n:::\n```\n";
  assert.equal(
    preprocess(src),
    "<!--callout:tip-->\nA\n<!--/callout-->\n\n```text\n::: tip\n:::\n```\n",
  );
});

test("bad callouts fail the build with a file and line", () => {
  assert.throws(() => preprocess("::: note\nx\n:::", "f.md"), /f\.md:1: unknown callout/);
  assert.throws(() => preprocess("::: tip\nx", "f.md"), /f\.md:1: callout "tip" is never closed/);
  assert.throws(() => preprocess(":::", "f.md"), /f\.md:1: ":::" closes no callout/);
});

test("callouts become asides even without blank lines around markers", async () => {
  const { tree } = await processMarkdown("Before.\n::: version\nUses React 19.\n:::\nAfter.", {
    file: "t.md",
    resolve,
  });
  const [aside] = find(tree, (el) => el.tagName === "aside");
  assert.equal(aside?.properties.dataCallout, "version");
  assert.equal(hastToString(aside!).trim(), "Uses React 19.");
  assert.equal(find(tree, (el) => el.tagName === "p").length, 3);
});

test("chapter and section headings are dropped and ### becomes h2", async () => {
  const { tree, toc } = await processMarkdown(
    "# Chapter 2.1 — T\n\n## 2.1.1 S\n\n### The problem\n\n#### Detail\n\ntext",
    { file: "t.md", resolve },
  );
  assert.deepEqual(find(tree, (el) => /^h\d$/.test(el.tagName)).map((el) => el.tagName), ["h2", "h3"]);
  assert.deepEqual(toc, [
    { id: "the-problem", text: "The problem", depth: 2 },
    { id: "detail", text: "Detail", depth: 3 },
  ]);
});

test("cross-references link every number in a list", async () => {
  const { tree } = await processMarkdown(
    "See Section 2.1.4 and Sections 2.1.4 to\n2.1.6, Section 3.1.1, Section 9.9.9 and Figure 2.1.1.",
    { file: "t.md", resolve },
  );
  const links = find(tree, (el) => el.tagName === "a").map((a) => [hastToString(a), a.properties.href]);
  assert.deepEqual(links, [
    ["Section 2.1.4", "/book/2.1/04-props/"],
    ["Sections 2.1.4", "/book/2.1/04-props/"],
    ["2.1.6", "/book/2.1/06-pure/"],
    ["Figure 2.1.1", "/book/2.1/05/#figure-2-1-1"],
  ]);
  const pending = find(tree, (el) => el.tagName === "span" && String(el.properties.className).includes("xref-pending"));
  assert.deepEqual(pending.map((el) => hastToString(el)), ["Section 3.1.1"]);
  const [p] = find(tree, (el) => el.tagName === "p");
  assert.equal(
    hastToString(p!),
    "See Section 2.1.4 and Sections 2.1.4 to\n2.1.6, Section 3.1.1, Section 9.9.9 and Figure 2.1.1.",
  );
});

test("references inside code are not linked", async () => {
  const { tree } = await processMarkdown("Run `Section 2.1.4` now.\n\n```text\nSection 2.1.4\n```", {
    file: "t.md",
    resolve,
  });
  assert.equal(find(tree, (el) => el.tagName === "a").length, 0);
});

test("code titles are extracted and highlighted; output blocks mark commands", async () => {
  const src = [
    "```tsx",
    "// file: examples/2.1/a.tsx",
    "const a = <p>hi</p>;",
    "```",
    "",
    "```text",
    "$ node a.mts",
    "ok",
    "```",
  ].join("\n");
  const { tree, css } = await processMarkdown(src, { file: "t.md", resolve });
  const blocks = find(tree, (el) => el.tagName === "codeblock");
  assert.equal(blocks.length, 2);
  assert.equal(blocks[0]!.properties.dataTitle, "examples/2.1/a.tsx");
  assert.equal(blocks[0]!.properties.dataCode, "const a = <p>hi</p>;");
  assert.equal(blocks[1]!.properties.dataVariant, "terminal");
  assert.equal(find(blocks[1]!, (el) => String(el.properties.class ?? el.properties.className).includes("cmd")).length, 1);
  // Shiki colored the JSX; each token's color pair became a class with a CSS rule.
  const colored = find(blocks[0]!, (el) => String(el.properties.className ?? "").includes("c-"));
  assert.ok(colored.length > 3);
  assert.equal(find(blocks[0]!, (el) => el.properties.style !== undefined).length, 0);
  assert.match(css, /^\.c-[0-9a-f]+-[0-9a-f]+\{color:#[0-9a-f]+\}/);
  assert.match(css, /:root\[data-theme=dark\] \.c-/);
});

test("a diagram followed by its caption becomes a figure with an id", async () => {
  const { tree } = await processMarkdown("```diagram\n+--+\n```\n\nFigure 2.1.1: Boxes", {
    file: "t.md",
    resolve,
  });
  const [figure] = find(tree, (el) => el.tagName === "figure");
  assert.equal(figure?.properties.id, "figure-2-1-1");
  assert.equal(hastToString(find(figure!, (el) => el.tagName === "figcaption")[0]!), "Figure 2.1.1: Boxes");
});

test("stray raw HTML is shown as text, never injected", async () => {
  const warnings: string[] = [];
  const { tree } = await processMarkdown("<script>alert(1)</script>\n\nok <b>x</b>", {
    file: "t.md",
    resolve,
    warn: (m) => warnings.push(m),
  });
  assert.equal(find(tree, (el) => el.tagName === "script" || el.tagName === "b").length, 0);
  assert.equal(warnings.length, 3);
});
