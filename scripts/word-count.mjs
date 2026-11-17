#!/usr/bin/env node
// file: scripts/word-count.mjs
// Counts words per chapter in book/**/*.md, with prose and code counted separately,
// and compares prose words with the 5,500-7,000 target from course/brief.md.
//
// Usage: node scripts/word-count.mjs [--sections] [book-directory]
//   --sections  also print one row per section file
import { readFile } from "node:fs/promises";
import path from "node:path";
import { compareNatural, listBookFiles, parseSectionName, scanLines } from "./lib/book.mjs";

const TARGET_MIN = 5500;
const TARGET_MAX = 7000;

const args = process.argv.slice(2);
const showSections = args.includes("--sections");
const bookDir = path.resolve(args.find((arg) => !arg.startsWith("--")) ?? "book");

// A word is a run of non-space characters that contains a letter or a digit,
// so Markdown punctuation such as "#", "-", "|" and ":::" is not counted.
function countWords(text) {
  let count = 0;
  for (const token of text.split(/\s+/)) {
    if (/[\p{L}\p{N}]/u.test(token)) count += 1;
  }
  return count;
}

function countFile(source) {
  let prose = 0;
  let code = 0;
  for (const record of scanLines(source)) {
    if (record.kind === "prose") prose += countWords(record.text);
    if (record.kind === "code") code += countWords(record.text);
  }
  return { prose, code };
}

function status(prose) {
  if (prose < TARGET_MIN) return `below target (${TARGET_MIN - prose} to go)`;
  if (prose > TARGET_MAX) return `above target (${prose - TARGET_MAX} over)`;
  return "within target";
}

const fmt = (value) => value.toLocaleString("en-US");
const chapters = new Map();
const unassigned = [];

for (const file of await listBookFiles(bookDir)) {
  const info = parseSectionName(path.basename(file));
  const counts = countFile(await readFile(file, "utf8"));
  if (info === null) {
    unassigned.push(path.relative(process.cwd(), file));
    continue;
  }
  const chapter = chapters.get(info.chapter) ?? { prose: 0, code: 0, sections: [] };
  chapter.prose += counts.prose;
  chapter.code += counts.code;
  chapter.sections.push({ section: info.section, ...counts });
  chapters.set(info.chapter, chapter);
}

if (chapters.size === 0) {
  console.log("word-count: no section files found under book/.");
} else {
  const header = ["Chapter", "Prose", "Code", "Status"];
  console.log(
    `${header[0].padEnd(10)}${header[1].padStart(8)}${header[2].padStart(8)}  ${header[3]}`,
  );
  let totalProse = 0;
  let totalCode = 0;
  for (const name of [...chapters.keys()].sort(compareNatural)) {
    const chapter = chapters.get(name);
    totalProse += chapter.prose;
    totalCode += chapter.code;
    const proseCell = fmt(chapter.prose).padStart(8);
    const codeCell = fmt(chapter.code).padStart(8);
    console.log(`${name.padEnd(10)}${proseCell}${codeCell}  ${status(chapter.prose)}`);
    if (showSections) {
      for (const section of chapter.sections) {
        const label = `  ${section.section}`.padEnd(10);
        console.log(`${label}${fmt(section.prose).padStart(8)}${fmt(section.code).padStart(8)}`);
      }
    }
  }
  console.log(`${"Total".padEnd(10)}${fmt(totalProse).padStart(8)}${fmt(totalCode).padStart(8)}`);
  console.log(`\nTarget: ${fmt(TARGET_MIN)}-${fmt(TARGET_MAX)} prose words per chapter.`);
}

if (unassigned.length > 0) {
  console.log("\nSkipped (file name is not X.Y.ZZ-slug.md):");
  for (const file of unassigned) console.log(`  ${file}`);
}
