import type { Metadata } from "next";
import Link from "next/link";
import { getBook } from "@/lib/content";
import { loadGlossary } from "@/lib/glossary";
import { GLOSSARY_FILE } from "@/lib/paths";
import { bookResolver, processMarkdown } from "@/lib/markdown/pipeline";
import { renderTree } from "@/lib/markdown/render";
import { GlossaryFilter } from "@/components/GlossaryFilter";

export const metadata: Metadata = {
  title: "Glossary",
  description: "Every term the book defines, with a one-line definition and the section that teaches it.",
};

export default async function GlossaryPage() {
  const book = getBook();
  const resolve = bookResolver(book);
  const entries = await Promise.all(
    loadGlossary(GLOSSARY_FILE).map(async (entry) => {
      const { tree } = await processMarkdown(entry.definition, { file: "course/glossary.md", resolve });
      const section = book.sectionById.get(entry.section) ?? null;
      const chapter = book.chapters.get(entry.section) ?? null;
      return { ...entry, tree, target: section ?? chapter };
    }),
  );
  const letters = [...new Set(entries.map((e) => e.term[0]!.toUpperCase()))];

  return (
    <main id="main" className="glossary">
      <header className="article-header">
        <h1>Glossary</h1>
        <p className="lead">
          Every term the book defines, and the section that teaches it. Terms are only used after
          they are defined, so this page is also a map of the course.
        </p>
        <nav className="letters" aria-label="Jump to letter">
          {letters.map((l) => (
            <a key={l} href={`#letter-${l}`}>
              {l}
            </a>
          ))}
        </nav>
      </header>
      <GlossaryFilter count={entries.length}>
        <dl className="glossary-list">
          {entries.map((entry, i) => {
            const letter = entry.term[0]!.toUpperCase();
            const first = i === 0 || entries[i - 1]!.term[0]!.toUpperCase() !== letter;
            return (
              <div key={entry.id} id={entry.id} data-term="" className="glossary-entry">
                {first && <span id={`letter-${letter}`} className="letter-anchor" />}
                <dt>
                  <a href={`#${entry.id}`}>{entry.term}</a>
                </dt>
                <dd>
                  <div className="prose prose-compact">{renderTree(entry.tree)}</div>
                  <p className="defined-in">
                    Defined in{" "}
                    {entry.target ? (
                      <Link href={entry.target.href} prefetch={false}>
                        {"chapterId" in entry.target ? "Section" : "Chapter"} {entry.section}
                      </Link>
                    ) : (
                      `Section ${entry.section}`
                    )}
                  </p>
                </dd>
              </div>
            );
          })}
        </dl>
      </GlossaryFilter>
    </main>
  );
}
