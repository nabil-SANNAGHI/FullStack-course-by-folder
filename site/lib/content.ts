// The book index: every written Part, chapter and section, in reading order, built
// from the file names and headings under book/. It validates the same rules as
// scripts/check-book.mjs that the site depends on, and fails the build loudly
// instead of rendering a broken page.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { BOOK_DIR, OUTLINE_FILE } from "./paths.ts";
import { loadOutline, type PlannedPart } from "./outline.ts";

export type SectionKind =
  | "intro" | "core" | "lab" | "clinic" | "exercises" | "interview" | "quiz"
  | "summary" | "answers";

export type Section = {
  id: string; // "2.1.4"
  chapterId: string; // "2.1"
  partId: string; // "02"
  slug: string; // "04-props-and-children"
  file: string; // absolute path
  repoPath: string; // "book/02-react/2.1.04-props-and-children.md"
  title: string; // "Props and the children prop"
  kind: SectionKind;
  href: string; // "/book/2-1/04-props-and-children/"
  source: string; // Markdown
  minutes: number; // reading time of the prose
};

export type Chapter = {
  id: string;
  slug: string; // "2-1"
  partId: string;
  title: string;
  href: string;
  sections: Section[];
};

export type Part = PlannedPart & {
  written: Chapter[];
  href: string; // anchor on the home page
};

export type Book = {
  parts: Part[];
  chapters: Map<string, Chapter>;
  sections: Section[]; // reading order
  sectionById: Map<string, Section>;
  figures: Map<string, Section>; // "2.1.1" -> section holding Figure 2.1.1
  planned: { chapters: Set<string>; sections: Set<string> };
};

const FILE = /^(\d+)\.(\d+)\.(\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/;
const SECTION_HEADING = /^## (\d+\.\d+\.\d+) (.+)$/;
const CHAPTER_HEADING = /^# Chapter (\d+\.\d+) — (.+)$/;
const CAPTION = /^[*_]?Figure (\d+\.\d+\.\d+): /;
const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const collator = new Intl.Collator("en", { numeric: true });

const KIND_BY_OUTLINE: Record<string, SectionKind> = {
  "why this matters": "intro",
  core: "core",
  lab: "lab",
  "guided lab": "lab",
  "debugging clinic": "clinic",
  exercises: "exercises",
  interview: "interview",
  quiz: "quiz",
  summary: "summary",
  "answer key": "answers",
};

export const KIND_LABEL: Record<SectionKind, string | null> = {
  intro: "Introduction",
  core: null,
  lab: "Guided lab",
  clinic: "Debugging clinic",
  exercises: "Exercises",
  interview: "Interview",
  quiz: "Quiz",
  summary: "Summary",
  answers: "Answer key",
};

// URL segments never contain dots: next/link and some static hosts treat "/book/2.1"
// as a file named "2" with extension ".1" and drop the trailing slash.
export function chapterSlug(id: string) {
  return id.replaceAll(".", "-");
}

export function chapterHref(id: string) {
  return `/book/${chapterSlug(id)}/`;
}

// Prose words / 230 per minute; code is read more slowly, at 1/3 of that.
function readingMinutes(source: string) {
  let prose = 0;
  let code = 0;
  let inFence = false;
  for (const line of source.split("\n")) {
    if (FENCE.test(line)) {
      inFence = !inFence;
      continue;
    }
    const words = line.split(/\s+/).filter(Boolean).length;
    if (inFence) code += words;
    else prose += words;
  }
  return Math.max(1, Math.round((prose + code * 3) / 230));
}

class ContentError extends Error {
  constructor(file: string, message: string) {
    super(`${path.relative(process.cwd(), file)}: ${message}`);
  }
}

export function loadBook(bookDir = BOOK_DIR, outlineFile = OUTLINE_FILE): Book {
  const outline = loadOutline(outlineFile);
  const planned = {
    chapters: new Set(outline.parts.flatMap((p) => p.chapters.map((c) => c.id))),
    sections: new Set(outline.sectionKinds.keys()),
  };
  const chapters = new Map<string, Chapter>();
  const sections: Section[] = [];
  const sectionById = new Map<string, Section>();
  const figures = new Map<string, Section>();

  for (const part of outline.parts) {
    let names: string[];
    try {
      names = readdirSync(path.join(bookDir, part.folder));
    } catch {
      continue; // Part not started
    }
    names = names.filter((n) => n.endsWith(".md")).sort(collator.compare);
    for (const name of names) {
      const file = path.join(bookDir, part.folder, name);
      const match = FILE.exec(name);
      if (!match) throw new ContentError(file, "file name is not X.Y.ZZ-slug.md");
      const [, p, c, s] = match as unknown as [string, string, string, string];
      const id = `${p}.${c}.${Number(s)}`;
      const chapterId = `${p}.${c}`;
      if (Number(p) !== part.number) {
        throw new ContentError(file, `belongs to Part ${p}, found in ${part.folder}/`);
      }
      const source = readFileSync(file, "utf8");
      const lines = source.split(/\r?\n/);
      let title: string | null = null;
      let chapterTitle: string | null = null;
      let inFence = false;
      for (const line of lines) {
        if (FENCE.test(line)) inFence = !inFence;
        if (inFence) continue;
        const heading = SECTION_HEADING.exec(line);
        if (heading) {
          if (title !== null) throw new ContentError(file, "more than one ## heading");
          if (heading[1] !== id) {
            throw new ContentError(file, `heading ${heading[1]} does not match ${id}`);
          }
          title = heading[2]!.trim();
        }
        const chapter = CHAPTER_HEADING.exec(line);
        if (chapter) {
          if (chapter[1] !== chapterId) {
            throw new ContentError(file, `chapter heading ${chapter[1]} in ${chapterId}`);
          }
          chapterTitle = chapter[2]!.trim();
        }
      }
      if (title === null) throw new ContentError(file, "no '## X.Y.Z Title' heading");

      let chapter = chapters.get(chapterId);
      if (!chapter) {
        const plannedTitle = part.chapters.find((ch) => ch.id === chapterId)?.title;
        const resolved = chapterTitle ?? plannedTitle;
        if (!resolved) throw new ContentError(file, `chapter ${chapterId} has no title`);
        chapter = {
          id: chapterId,
          slug: chapterSlug(chapterId),
          partId: part.id,
          title: resolved,
          href: chapterHref(chapterId),
          sections: [],
        };
        chapters.set(chapterId, chapter);
      } else if (chapterTitle) {
        throw new ContentError(file, "'# Chapter' heading outside the chapter's first file");
      }
      if (sectionById.has(id)) throw new ContentError(file, `duplicate section ${id}`);

      const outlineKind = outline.sectionKinds.get(id);
      const section: Section = {
        id,
        chapterId,
        partId: part.id,
        slug: `${s}-${match[4]}`,
        file,
        repoPath: `book/${part.folder}/${name}`,
        title,
        kind: (outlineKind && KIND_BY_OUTLINE[outlineKind]) || "core",
        href: `${chapterHref(chapterId)}${s}-${match[4]}/`,
        source,
        minutes: readingMinutes(source),
      };
      chapter.sections.push(section);
      sections.push(section);
      sectionById.set(id, section);

      inFence = false;
      for (const line of lines) {
        if (FENCE.test(line)) inFence = !inFence;
        const caption = !inFence && CAPTION.exec(line);
        if (caption) {
          if (figures.has(caption[1]!)) {
            throw new ContentError(file, `duplicate Figure ${caption[1]}`);
          }
          figures.set(caption[1]!, section);
        }
      }
    }
  }

  const parts: Part[] = outline.parts.map((part) => ({
    ...part,
    href: `/#part-${part.id}`,
    written: part.chapters
      .map((c) => chapters.get(c.id))
      .filter((c): c is Chapter => c !== undefined),
  }));
  for (const chapter of chapters.values()) {
    if (!planned.chapters.has(chapter.id)) {
      throw new Error(`Chapter ${chapter.id} is written but missing from course/outline.md`);
    }
  }
  return { parts, chapters, sections, sectionById, figures, planned };
}

let cached: Book | null = null;

// One index per build worker: the files do not change during a build. In
// development the cache is skipped so edits to book/ show up on reload.
export function getBook(): Book {
  if (process.env.NODE_ENV !== "production") return loadBook();
  cached ??= loadBook();
  return cached;
}

export function neighbors(book: Book, section: Section) {
  const index = book.sections.indexOf(section);
  return {
    previous: index > 0 ? book.sections[index - 1]! : null,
    next: index < book.sections.length - 1 ? book.sections[index + 1]! : null,
  };
}
