"use client";
// Filters the server-rendered glossary list in place by term and definition text.
import { useEffect, useRef, useState, type ReactNode } from "react";

export function GlossaryFilter({ count, children }: { count: number; children: ReactNode }) {
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(count);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query.trim().toLowerCase();
    let visible = 0;
    for (const row of list.current?.querySelectorAll<HTMLElement>("[data-term]") ?? []) {
      const match = !q || (row.textContent ?? "").toLowerCase().includes(q);
      row.hidden = !match;
      if (match) visible += 1;
    }
    setShown(visible);
  }, [query]);

  return (
    <>
      <div className="glossary-filter">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter terms..."
          aria-label="Filter glossary terms"
        />
        <span aria-live="polite">
          {shown} of {count} terms
        </span>
      </div>
      <div ref={list}>{children}</div>
    </>
  );
}
