// Parses the table in course/glossary.md: | Term | Defined in section | Definition |
// Cells may contain escaped pipes (\|) and inline Markdown (code spans).
import { readFileSync } from "node:fs";

export type GlossaryEntry = { term: string; section: string; definition: string; id: string };

export function splitRow(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inCode = false;
  const body = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i]!;
    if (ch === "\\" && body[i + 1] === "|") {
      current += "|";
      i += 1;
    } else if (ch === "`") {
      inCode = !inCode;
      current += ch;
    } else if (ch === "|" && !inCode) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function termId(term: string) {
  return term
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function parseGlossary(source: string): GlossaryEntry[] {
  const entries: GlossaryEntry[] = [];
  for (const line of source.split(/\r?\n/)) {
    if (!line.startsWith("|") || /^\|\s*(Term|---)/.test(line)) continue;
    const [term, section, definition] = splitRow(line);
    if (!term || !section || definition === undefined) continue;
    entries.push({ term, section, definition, id: termId(term) });
  }
  return entries.sort((a, b) => a.term.localeCompare(b.term, "en", { sensitivity: "base" }));
}

export function loadGlossary(file: string) {
  return parseGlossary(readFileSync(file, "utf8"));
}
