#!/usr/bin/env node
// file: scripts/check-refs.mjs
// Checks that every cross-reference in book/**/*.md resolves:
//   "Section X.Y.Z" -> a "## X.Y.Z" heading in the book
//   "Chapter X.Y"   -> a "# Chapter X.Y" heading in the book
//   "Figure X.Y.Z"  -> a "Figure X.Y.Z: caption" in the book
// A reference to a section or chapter that is planned in course/outline.md but not
// written yet is reported as a forward reference (a note, not an error).
// Exits with code 1 if any reference resolves to nothing.
//
// Usage: node scripts/check-refs.mjs [book-directory]   (default: book)
// Targets are read from the whole book (BOOK_ROOT, default "book"), so references
// from one Part to another resolve.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { listBookFiles, scanLines } from "./lib/book.mjs";

const bookDir = path.resolve(process.argv[2] ?? "book");
const outlinePath = path.resolve("course/outline.md");

const sections = new Set();
const chapters = new Set();
const figures = new Set();
const references = [];

const SECTION_HEADING = /^## (\d+\.\d+\.\d+) /;
const CHAPTER_HEADING = /^# Chapter (\d+\.\d+) /;
const CAPTION = /^[*_]?Figure (\d+\.\d+\.\d+): /;
const IMAGE_CAPTION = /!\[Figure (\d+\.\d+\.\d+): /g;
const REFERENCE = /\b(Section|Chapter|Figure)s? (\d+\.\d+(?:\.\d+)?)\b/g;

for (const file of await listBookFiles(path.resolve(process.env.BOOK_ROOT ?? "book"))) {
  const source = await readFile(file, "utf8");
  for (const record of scanLines(source)) {
    if (record.kind !== "prose") continue;
    const text = record.text.trim();
    const section = SECTION_HEADING.exec(text);
    if (section !== null) sections.add(section[1]);
    const chapter = CHAPTER_HEADING.exec(text);
    if (chapter !== null) chapters.add(chapter[1]);
    const caption = CAPTION.exec(text);
    if (caption !== null) figures.add(caption[1]);
    for (const image of text.matchAll(IMAGE_CAPTION)) figures.add(image[1]);
  }
}

for (const file of await listBookFiles(bookDir)) {
  const source = await readFile(file, "utf8");
  for (const record of scanLines(source)) {
    if (record.kind !== "prose") continue;
    const text = record.text.trim();
    if (SECTION_HEADING.test(text) || CHAPTER_HEADING.test(text) || CAPTION.test(text)) {
      continue;
    }
    // "![Figure 1.1.3: caption](...)" defines a figure; it is not a reference.
    const withoutImageCaptions = text.replace(/!\[Figure [^\]]*\]/g, "");
    for (const match of withoutImageCaptions.matchAll(REFERENCE)) {
      const kind = match[1];
      const target = match[2];
      references.push({ file: path.relative(process.cwd(), file), record, kind, target });
    }
  }
}

const planned = { sections: new Set(), chapters: new Set() };
try {
  for (const line of (await readFile(outlinePath, "utf8")).split("\n")) {
    const chapter = /^- (\d+\.\d+) /.exec(line);
    if (chapter !== null) planned.chapters.add(chapter[1]);
    const section = /^\s+- (\d+\.\d+\.\d+) /.exec(line);
    if (section !== null) planned.sections.add(section[1]);
  }
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const errors = [];
const forward = [];
for (const { file, record, kind, target } of references) {
  const where = `${file}:${record.lineNo}`;
  const depth = target.split(".").length;
  let found = false;
  let plannedOnly = false;
  if (kind === "Section") {
    found = depth === 3 && sections.has(target);
    plannedOnly = depth === 3 && planned.sections.has(target);
  } else if (kind === "Chapter") {
    found = depth === 2 && chapters.has(target);
    plannedOnly = depth === 2 && planned.chapters.has(target);
  } else {
    found = depth === 3 && figures.has(target);
  }
  if (found) continue;
  if (plannedOnly) {
    forward.push(`${where}: ${kind} ${target} is planned but not written yet`);
  } else {
    errors.push(`${where}: ${kind} ${target} does not exist`);
  }
}

for (const line of errors) console.log(line);
if (forward.length > 0) {
  console.log("Forward references (not errors):");
  for (const line of forward) console.log(`  ${line}`);
}
console.log(
  `check-refs: ${references.length} reference(s), ${errors.length} broken, ` +
    `${forward.length} forward.`,
);
if (errors.length > 0) process.exitCode = 1;
