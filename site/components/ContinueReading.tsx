"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LAST_READ_KEY, readVisited, type LastRead } from "./ReadingTracker";

export function ContinueReading({ total, firstHref }: { total: number; firstHref: string }) {
  const [last, setLast] = useState<LastRead | null>(null);
  const [visited, setVisited] = useState(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LAST_READ_KEY);
      if (raw) setLast(JSON.parse(raw) as LastRead);
    } catch {
      // ignore unreadable storage
    }
    setVisited(readVisited().size);
  }, []);

  if (!last) {
    return (
      <Link className="button button-primary" href={firstHref}>
        Start reading
      </Link>
    );
  }
  const percent = Math.min(100, Math.round((visited / total) * 100));
  return (
    <div className="continue">
      <Link className="button button-primary" href={last.href}>
        Continue: {last.id} {last.title}
      </Link>
      <p className="continue-meta">
        You have opened {visited} of {total} sections ({percent}%) in this browser.
      </p>
    </div>
  );
}
