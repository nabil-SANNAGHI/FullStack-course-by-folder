#!/usr/bin/env node
// file: scripts/check-book.mjs
// Checks every book/**/*.md file against the formatting rules in
// course/style-guide.md and prints each problem as "file:line: message".
// Exits with code 1 if any problem is found.
//
// Usage: node scripts/check-book.mjs [book-directory]   (default: book)
import { readFile } from "node:fs/promises";
import path from "node:path";
import { listBookFiles, parseSectionName, scanLines } from "./lib/book.mjs";

const MAX_CODE_LINE = 90;
const CALLOUT_TYPES = new Set(["tip", "warning", "version", "interview", "exercise"]);
const FIGURE_LANGS = new Set(["diagram", "mermaid"]);
const CAPTION = /^[*_]?Figure (\d+)\.(\d+)\.(\d+): \S/;
const IMAGE = /!\[([^\]]*)\]\(/g;
// CommonMark lets an ordered list interrupt a paragraph only when it starts at 1, so a
// wrapped prose line starting "1. " or "1) " silently becomes a list.
const STARTS_LIST_AT_ONE = /^ {0,3}1[.)] /;
const LIST_ITEM = /^ *([-*+]|\d{1,9}[.)])( |$)/;
const NOT_PARAGRAPH = /^ *(#|:::|\||>)/;

const bookDir = path.resolve(process.argv[2] ?? "book");
const problems = [];
const figureSeen = new Map(); // "1.1.3" -> "file:line"

function report(file, lineNo, message) {
  problems.push({ file, lineNo, message });
}

// True when a prose line would turn the paragraph it continues into an ordered list.
function interruptsParagraph(records, index) {
  const record = records[index];
  if (!STARTS_LIST_AT_ONE.test(record.text) || index === 0) return false;
  const previous = records[index - 1];
  if (previous.kind !== "prose" || previous.text.trim() === "") return false;
  return !LIST_ITEM.test(previous.text) && !NOT_PARAGRAPH.test(previous.text);
}

// The caption must be on the next line after a figure, or after one blank line.
function findCaption(records, closeIndex) {
  for (let i = closeIndex + 1; i <= closeIndex + 2 && i < records.length; i += 1) {
    const record = records[i];
    if (record.kind !== "prose") return null;
    if (record.text.trim() === "") continue;
    return CAPTION.test(record.text.trim()) ? record : null;
  }
  return null;
}

function checkFigureNumber(file, lineNo, captionText, chapter) {
  const match = CAPTION.exec(captionText.trim());
  if (match === null) return;
  const number = `${match[1]}.${match[2]}.${match[3]}`;
  if (chapter !== null && `${match[1]}.${match[2]}` !== chapter) {
    report(file, lineNo, `figure ${number} is numbered outside chapter ${chapter}`);
  }
  const previous = figureSeen.get(number);
  if (previous !== undefined) {
    report(file, lineNo, `figure number ${number} already used at ${previous}`);
  } else {
    figureSeen.set(number, `${file}:${lineNo}`);
  }
}

function checkCallout(file, record, stack) {
  const text = record.text.trimEnd();
  if (!text.startsWith(":::")) return;
  if (/^::::/.test(text)) {
    report(file, record.lineNo, "callout markers use exactly three colons");
    return;
  }
  if (text === ":::") {
    if (stack.length === 0) {
      report(file, record.lineNo, 'closing ":::" without an open callout');
    } else {
      stack.pop();
    }
    return;
  }
  const spaced = /^::: (\S+)$/.exec(text);
  if (spaced !== null) {
    if (!CALLOUT_TYPES.has(spaced[1])) {
      const allowed = [...CALLOUT_TYPES].join(", ");
      report(file, record.lineNo, `unknown callout "${spaced[1]}" (allowed: ${allowed})`);
    }
    if (stack.length > 0) {
      report(file, record.lineNo, "callouts must not be nested");
    }
    stack.push(record.lineNo);
    return;
  }
  const unspaced = /^:::([A-Za-z]\S*)$/.exec(text);
  if (unspaced !== null) {
    report(file, record.lineNo, `callout marker needs a space: "::: ${unspaced[1]}"`);
    stack.push(record.lineNo);
    return;
  }
  report(file, record.lineNo, `malformed callout marker "${text}"`);
}

async function checkFile(absolutePath) {
  const file = path.relative(process.cwd(), absolutePath);
  const fileName = path.basename(absolutePath);
  const sectionInfo = parseSectionName(fileName);
  const chapter = sectionInfo?.chapter ?? null;

  if (sectionInfo === null) {
    report(file, 1, "file name must look like 1.1.03-short-slug.md");
  } else {
    const partFolder = /^(\d{2})-/.exec(path.basename(path.dirname(absolutePath)));
    if (partFolder === null || Number(partFolder[1]) !== sectionInfo.part) {
      report(file, 1, `section ${sectionInfo.section} is not in its Part's folder`);
    }
  }

  const source = await readFile(absolutePath, "utf8");
  const records = [...scanLines(source)];
  const calloutStack = [];

  for (const [index, record] of records.entries()) {
    switch (record.kind) {
      case "fence-open":
        if (record.lang === "") {
          report(file, record.lineNo, "code fence without a language tag");
        }
        break;
      case "code": {
        const length = [...record.text].length;
        if (length > MAX_CODE_LINE) {
          const limit = `max ${MAX_CODE_LINE}`;
          report(file, record.lineNo, `code line is ${length} characters (${limit})`);
        }
        break;
      }
      case "fence-close":
        if (FIGURE_LANGS.has(record.lang)) {
          const caption = findCaption(records, index);
          if (caption === null) {
            report(
              file,
              record.lineNo,
              `${record.lang} figure without a "Figure N.N.N: caption" line after it`,
            );
          } else {
            checkFigureNumber(file, caption.lineNo, caption.text, chapter);
          }
        }
        break;
      case "unclosed":
        report(file, record.lineNo, "code fence is never closed");
        break;
      case "prose":
        checkCallout(file, record, calloutStack);
        if (interruptsParagraph(records, index)) {
          report(file, record.lineNo, 'prose line starts with "1." and becomes a list');
        }
        for (const image of record.text.matchAll(IMAGE)) {
          const alt = image[1] ?? "";
          if (!CAPTION.test(alt)) {
            report(file, record.lineNo, 'image alt text must be "Figure N.N.N: caption"');
          } else {
            checkFigureNumber(file, record.lineNo, alt, chapter);
          }
        }
        break;
    }
  }

  for (const lineNo of calloutStack) {
    report(file, lineNo, 'callout is never closed with ":::"');
  }
}

const files = await listBookFiles(bookDir);
for (const file of files) {
  await checkFile(file);
}

problems.sort((a, b) => a.file.localeCompare(b.file) || a.lineNo - b.lineNo);
for (const { file, lineNo, message } of problems) {
  console.log(`${file}:${lineNo}: ${message}`);
}
const fileWord = files.length === 1 ? "file" : "files";
if (problems.length > 0) {
  console.log(`\n${problems.length} problem(s) in ${files.length} ${fileWord}.`);
  process.exitCode = 1;
} else {
  console.log(`check-book: ${files.length} ${fileWord} checked, no problems.`);
}
