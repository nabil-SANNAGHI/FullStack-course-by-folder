import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBook, KIND_LABEL, neighbors } from "@/lib/content";
import { processSection } from "@/lib/render-section";
import { renderTree } from "@/lib/markdown/render";
import { SOURCE_URL } from "@/lib/paths";
import { Sidebar } from "@/components/Sidebar";
import { Toc } from "@/components/Toc";
import { PrevNext } from "@/components/PrevNext";
import { ReadingTracker } from "@/components/ReadingTracker";

// Only the sections that exist at build time; any other URL is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  const { chapters, sections } = getBook();
  return sections.map((s) => ({ chapter: chapters.get(s.chapterId)!.slug, section: s.slug }));
}

function findSection(chapterSlug: string, slug: string) {
  const book = getBook();
  return book.sections.find(
    (s) => book.chapters.get(s.chapterId)!.slug === chapterSlug && s.slug === slug,
  );
}

export async function generateMetadata(props: PageProps<"/book/[chapter]/[section]">): Promise<Metadata> {
  const { chapter, section: slug } = await props.params;
  const section = findSection(chapter, slug);
  if (!section) return {};
  const { description } = await processSection(section);
  return {
    title: `${section.id} ${section.title}`,
    description,
    alternates: { canonical: section.href },
  };
}

export default async function SectionPage(props: PageProps<"/book/[chapter]/[section]">) {
  const { chapter: chapterId, section: slug } = await props.params;
  const section = findSection(chapterId, slug);
  if (!section) notFound();
  const book = getBook();
  const chapter = book.chapters.get(section.chapterId)!;
  const part = book.parts.find((p) => p.id === section.partId)!;
  const { tree, toc, css } = await processSection(section);
  const { previous, next } = neighbors(book, section);
  const kind = KIND_LABEL[section.kind];

  return (
    <div className="reader">
      {css && <style>{css}</style>}
      <Sidebar book={book} partId={part.id} chapterId={chapter.id} current={section} />
      <main id="main" className="article-column">
        <article className="article" data-pagefind-body="">
          <header className="article-header">
            <nav className="breadcrumb" aria-label="Breadcrumb" data-pagefind-ignore="">
              <Link href={part.href}>Part {part.id}</Link>
              <span aria-hidden="true">/</span>
              <Link href={chapter.href}>
                Chapter {chapter.id} · {chapter.title}
              </Link>
            </nav>
            <h1 data-pagefind-meta="title">
              <span className="h1-num">{section.id}</span> {section.title}
            </h1>
            <p className="article-meta" data-pagefind-ignore="">
              {kind && <span className={`kind kind-${section.kind}`}>{kind}</span>}
              <span>{section.minutes} min read</span>
              {SOURCE_URL && (
                <a href={`${SOURCE_URL}/${section.repoPath}`} rel="noreferrer">
                  View source
                </a>
              )}
            </p>
          </header>
          <div className="prose">{renderTree(tree)}</div>
        </article>
        <PrevNext previous={previous} next={next} />
      </main>
      <aside className="toc-column">
        <Toc items={toc} />
      </aside>
      <ReadingTracker id={section.id} title={section.title} href={section.href} />
    </div>
  );
}
