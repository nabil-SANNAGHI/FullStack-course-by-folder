// Book navigation for the current Part: every planned chapter (written ones are
// links) and, for the current chapter, its sections. Desktop shows it as a sticky
// column; narrow screens get the same list in a closed <details> element above the
// article (no JavaScript needed), so the text is not pushed below the fold.
import Link from "next/link";
import { KIND_LABEL, type Book, type Section } from "@/lib/content";
import { ActiveIntoView } from "./ActiveIntoView";

export function Sidebar({ book, partId, chapterId, current }: {
  book: Book;
  partId: string;
  chapterId: string;
  current?: Section;
}) {
  const part = book.parts.find((p) => p.id === partId)!;
  const list = (
        <ol className="sidebar-chapters">
          {part.chapters.map((planned) => {
            const chapter = book.chapters.get(planned.id);
            const isCurrent = planned.id === chapterId;
            return (
              <li key={planned.id} className={isCurrent ? "is-current" : undefined}>
                {chapter ? (
                  <Link
                    href={chapter.href}
                    className="sidebar-chapter"
                    aria-current={isCurrent && !current ? "page" : undefined}
                  >
                    <span className="num">{planned.id}</span>
                    <span>{chapter.title}</span>
                  </Link>
                ) : (
                  <span className="sidebar-chapter is-planned" title="Not published yet">
                    <span className="num">{planned.id}</span>
                    <span>{planned.title}</span>
                  </span>
                )}
                {isCurrent && chapter && (
                  <ol className="sidebar-sections">
                    {chapter.sections.map((s) => (
                      <li key={s.id}>
                        <Link
                          href={s.href}
                          aria-current={s.id === current?.id ? "page" : undefined}
                        >
                          <span className="num">{s.id}</span>
                          <span>{s.title}</span>
                          {KIND_LABEL[s.kind] && s.kind !== "core" && (
                            <span className={`kind kind-${s.kind}`}>{KIND_LABEL[s.kind]}</span>
                          )}
                        </Link>
                      </li>
                    ))}
                  </ol>
                )}
              </li>
            );
          })}
        </ol>
  );
  const heading = `Part ${part.id} · ${part.title}`;
  return (
    <>
      <nav className="sidebar sidebar-desktop" aria-label={`Part ${part.id} chapters`}>
        <p className="sidebar-summary">{heading}</p>
        {list}
        <ActiveIntoView />
      </nav>
      <nav className="sidebar-mobile" aria-label={`Part ${part.id} chapters`}>
        <details className="sidebar-details">
          <summary className="sidebar-summary">
            <span>{heading}</span>
            <span className="sidebar-where">{current ? current.id : `Chapter ${chapterId}`}</span>
          </summary>
          {list}
        </details>
      </nav>
    </>
  );
}
