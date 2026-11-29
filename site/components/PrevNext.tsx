import Link from "next/link";
import type { Section } from "@/lib/content";

export function PrevNext({ previous, next }: { previous: Section | null; next: Section | null }) {
  return (
    <nav className="prev-next" aria-label="Previous and next section">
      {previous ? (
        <Link href={previous.href} className="prev" rel="prev">
          <span className="dir">Previous</span>
          <span className="t">
            {previous.id} {previous.title}
          </span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link href={next.href} className="next" rel="next">
          <span className="dir">Next</span>
          <span className="t">
            {next.id} {next.title}
          </span>
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
