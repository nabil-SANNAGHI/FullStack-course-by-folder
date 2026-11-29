// Parses course/outline.md: every planned Part and chapter, and the kind of each
// section ("core", "lab", "quiz", ...). The book files say what is written; the
// outline says what is planned, so the home page can show the whole course.
import { readFileSync } from "node:fs";

export type PlannedPart = {
  id: string; // "02"
  number: number; // 2
  title: string; // "React"
  folder: string; // "02-react"
  chapters: PlannedChapter[];
};

export type PlannedChapter = { id: string; title: string };

const PART = /^## Part (\d{2}) — (.+?) \(book\/([a-z0-9-]+)\/\)\s*$/;
const CHAPTER = /^- (\d+\.\d+) (.+)$/;
const SECTION = /^\s+- (\d+\.\d+\.\d+) .*\(([^)]*)\) -> \S+\.md\s*$/;

export function parseOutline(source: string) {
  const parts: PlannedPart[] = [];
  const sectionKinds = new Map<string, string>();
  for (const line of source.split(/\r?\n/)) {
    const part = PART.exec(line);
    if (part) {
      const [, id, title, folder] = part as unknown as [string, string, string, string];
      parts.push({ id, number: Number(id), title, folder, chapters: [] });
      continue;
    }
    const chapter = CHAPTER.exec(line);
    if (chapter && parts.length > 0) {
      parts.at(-1)!.chapters.push({ id: chapter[1]!, title: chapter[2]!.trim() });
      continue;
    }
    const section = SECTION.exec(line);
    if (section) sectionKinds.set(section[1]!, section[2]!.split(";")[0]!.trim());
  }
  return { parts, sectionKinds };
}

export function loadOutline(file: string) {
  return parseOutline(readFileSync(file, "utf8"));
}
