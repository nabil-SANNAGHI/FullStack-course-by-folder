// file: scripts/lib/book.mjs
// Shared helpers for the book scripts: find section files in reading order and
// split Markdown into fenced-code and prose lines.
import { readdir } from "node:fs/promises";
import path from "node:path";

// Section file name: 1.1.03-values-primitives-references.md
export const SECTION_FILE = /^(\d+)\.(\d+)\.(\d{2})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;

const collator = new Intl.Collator("en", { numeric: true });

// Natural order, so 1.2.01 sorts before 1.10.01.
export function compareNatural(a, b) {
  return collator.compare(a, b);
}

export async function listBookFiles(bookDir) {
  let entries;
  try {
    entries = await readdir(bookDir, { withFileTypes: true, recursive: true });
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort(compareNatural);
}

// "1.1.03-x.md" -> { part: 1, chapter: "1.1", section: "1.1.3" }; null if not a match.
export function parseSectionName(fileName) {
  const match = SECTION_FILE.exec(fileName);
  if (match === null) return null;
  const [, part, chapter, section] = match;
  return {
    part: Number(part),
    chapter: `${part}.${chapter}`,
    section: `${part}.${chapter}.${Number(section)}`,
  };
}

const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})(.*)$/;

// Yields one record per line:
// { lineNo, text, kind: "prose" | "fence-open" | "code" | "fence-close", lang }
// "lang" is the fence's language tag ("" if missing) for fence and code lines.
// An unclosed fence at the end of the file yields a final { kind: "unclosed" } record.
export function* scanLines(source) {
  const lines = source.split(/\r?\n/);
  let fence = null;
  for (const [index, text] of lines.entries()) {
    const lineNo = index + 1;
    if (fence === null) {
      const open = FENCE_OPEN.exec(text);
      const info = open?.[2]?.trim() ?? "";
      const validInfo = open !== null && !(open[1][0] === "`" && info.includes("`"));
      if (validInfo) {
        const lang = info.split(/\s+/)[0] ?? "";
        fence = { marker: open[1], lang, lineNo };
        yield { lineNo, text, kind: "fence-open", lang };
      } else {
        yield { lineNo, text, kind: "prose", lang: "" };
      }
      continue;
    }
    const close = /^ {0,3}(`{3,}|~{3,})\s*$/.exec(text);
    const closes =
      close !== null &&
      close[1][0] === fence.marker[0] &&
      close[1].length >= fence.marker.length;
    if (closes) {
      yield { lineNo, text, kind: "fence-close", lang: fence.lang };
      fence = null;
    } else {
      yield { lineNo, text, kind: "code", lang: fence.lang };
    }
  }
  if (fence !== null) {
    yield { lineNo: fence.lineNo, text: "", kind: "unclosed", lang: fence.lang };
  }
}
