import Link from "next/link";
import { getBook } from "@/lib/content";
import { BOOK_TITLE } from "@/lib/site";
import { ContinueReading } from "@/components/ContinueReading";

export default function HomePage() {
  const book = getBook();
  const written = book.sections.length;
  const hours = Math.round(book.sections.reduce((sum, s) => sum + s.minutes, 0) / 60);
  const plannedChapters = book.parts.reduce((sum, p) => sum + p.chapters.length, 0);

  return (
    <main id="main" className="home">
      <section className="hero">
        <p className="eyebrow">Course-book</p>
        <h1>{BOOK_TITLE}</h1>
        <p className="lead">
          Learn the full stack the way senior engineers use it: every concept motivated by a
          real problem, explained from the inside, run for real and tested, then practiced in
          one growing production project, Acme Orders.
        </p>
        <ContinueReading total={written} firstHref={book.sections[0]!.href} />
        <dl className="stats">
          <div>
            <dt>Published</dt>
            <dd>
              {book.chapters.size} of {plannedChapters} chapters
            </dd>
          </div>
          <div>
            <dt>Sections</dt>
            <dd>{written}</dd>
          </div>
          <div>
            <dt>Reading time</dt>
            <dd>about {hours} hours</dd>
          </div>
        </dl>
      </section>

      <section className="roadmap" aria-labelledby="contents-title">
        <h2 id="contents-title">Contents</h2>
        {book.parts.map((part) => {
          const published = part.written.length;
          return (
            <section
              key={part.id}
              id={`part-${part.id}`}
              className={`part ${published === 0 ? "part-planned" : ""}`}
              aria-labelledby={`part-${part.id}-title`}
            >
              <header className="part-header">
                <h3 id={`part-${part.id}-title`}>
                  <span className="num">Part {part.id}</span> {part.title}
                </h3>
                <span className="part-status">
                  {published === 0
                    ? "Coming soon"
                    : published === part.chapters.length
                      ? "Complete"
                      : `${published} of ${part.chapters.length} chapters`}
                </span>
              </header>
              <ol className="part-chapters">
                {part.chapters.map((planned) => {
                  const chapter = book.chapters.get(planned.id);
                  return (
                    <li key={planned.id}>
                      {chapter ? (
                        <Link href={chapter.href}>
                          <span className="num">{planned.id}</span>
                          <span>{chapter.title}</span>
                        </Link>
                      ) : (
                        <span className="is-planned">
                          <span className="num">{planned.id}</span>
                          <span>{planned.title}</span>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </section>
    </main>
  );
}
