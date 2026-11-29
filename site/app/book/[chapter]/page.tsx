import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBook, KIND_LABEL } from "@/lib/content";
import { Sidebar } from "@/components/Sidebar";

export const dynamicParams = false;

export function generateStaticParams() {
  return [...getBook().chapters.values()].map((c) => ({ chapter: c.slug }));
}

function findChapter(slug: string) {
  return [...getBook().chapters.values()].find((c) => c.slug === slug);
}

export async function generateMetadata(props: PageProps<"/book/[chapter]">): Promise<Metadata> {
  const { chapter: slug } = await props.params;
  const chapter = findChapter(slug);
  return chapter ? { title: `Chapter ${chapter.id}: ${chapter.title}` } : {};
}

export default async function ChapterPage(props: PageProps<"/book/[chapter]">) {
  const { chapter: slug } = await props.params;
  const book = getBook();
  const chapter = findChapter(slug);
  if (!chapter) notFound();
  const part = book.parts.find((p) => p.id === chapter.partId)!;
  const minutes = chapter.sections.reduce((sum, s) => sum + s.minutes, 0);

  return (
    <div className="reader reader-no-toc">
      <Sidebar book={book} partId={part.id} chapterId={chapter.id} />
      <main id="main" className="article-column">
        <header className="article-header">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link href={part.href}>
              Part {part.id} · {part.title}
            </Link>
          </nav>
          <h1>
            <span className="h1-num">Chapter {chapter.id}</span> {chapter.title}
          </h1>
          <p className="article-meta">
            <span>{chapter.sections.length} sections</span>
            <span>about {Math.round(minutes / 6) / 10} hours</span>
          </p>
        </header>
        <ol className="chapter-sections">
          {chapter.sections.map((s) => (
            <li key={s.id}>
              <Link href={s.href}>
                <span className="num">{s.id}</span>
                <span className="t">{s.title}</span>
                {s.kind !== "core" && KIND_LABEL[s.kind] && (
                  <span className={`kind kind-${s.kind}`}>{KIND_LABEL[s.kind]}</span>
                )}
                <span className="min">{s.minutes} min</span>
              </Link>
            </li>
          ))}
        </ol>
        <Link className="button button-primary" href={chapter.sections[0]!.href}>
          Start Chapter {chapter.id}
        </Link>
      </main>
    </div>
  );
}
