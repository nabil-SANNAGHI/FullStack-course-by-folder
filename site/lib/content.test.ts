// Runs against the real book/, outline and glossary in this repository.
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadBook } from "./content.ts";
import { loadGlossary, splitRow } from "./glossary.ts";
import { GLOSSARY_FILE } from "./paths.ts";
import { bookResolver, processMarkdown } from "./markdown/pipeline.ts";

const book = loadBook();

test("sections are in natural reading order", () => {
  const ids = book.sections.map((s) => s.id);
  assert.ok(ids.indexOf("2.1.13") < ids.indexOf("2.2.1"));
  assert.ok(ids.indexOf("2.9.1") < ids.indexOf("2.10.1"));
  assert.ok(ids.indexOf("2.1.9") < ids.indexOf("2.1.10"));
});

test("every section has a title, kind and unique href", () => {
  const hrefs = new Set(book.sections.map((s) => s.href));
  assert.equal(hrefs.size, book.sections.length);
  assert.equal(book.sectionById.get("2.1.4")?.title, "Props and the children prop");
  assert.equal(book.sectionById.get("2.1.4")?.href, "/book/2-1/04-props-and-children/");
  assert.equal(book.sectionById.get("2.1.7")?.kind, "lab");
  assert.equal(book.sectionById.get("2.1.13")?.kind, "answers");
});

test("chapters take their title from the '# Chapter' heading", () => {
  assert.equal(book.chapters.get("2.1")?.title, "React's Mental Model: Components, JSX & Rendering");
  const react = book.parts.find((p) => p.id === "02");
  assert.equal(react?.written.length, 11);
  assert.equal(book.parts.length, 10);
});

test("every written section renders, and every reference resolves", async () => {
  const resolve = bookResolver(book);
  for (const section of book.sections) {
    const warnings: string[] = [];
    const { toc } = await processMarkdown(section.source, {
      file: section.repoPath,
      resolve,
      warn: (m) => warnings.push(m),
    });
    assert.deepEqual(warnings, [], section.repoPath);
    assert.equal(new Set(toc.map((t) => t.id)).size, toc.length, `duplicate ids in ${section.repoPath}`);
  }
});

test("glossary rows split on unescaped pipes only", () => {
  assert.deepEqual(splitRow("| a | 1.2 | x `a \\| b` y |"), ["a", "1.2", "x `a | b` y"]);
  assert.deepEqual(splitRow("| a | 1.2 | `x | y` |"), ["a", "1.2", "`x | y`"]);
  const glossary = loadGlossary(GLOSSARY_FILE);
  assert.ok(glossary.length > 50);
  assert.equal(new Set(glossary.map((g) => g.id)).size, glossary.length, "duplicate term ids");
});
