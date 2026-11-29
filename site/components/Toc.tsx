"use client";
// "On this page": the section's headings, with the one being read highlighted.
import { useEffect, useState } from "react";
import type { TocItem } from "@/lib/markdown/pipeline";

export function Toc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const headings = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);
    if (headings.length === 0) return;
    // The active heading is the last one above a line 25% down the viewport.
    function update() {
      const line = window.innerHeight * 0.25;
      let current: string | null = headings[0]!.id;
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top <= line) current = heading.id;
        else break;
      }
      setActive(current);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [items]);

  if (items.length < 2) return null;
  return (
    <nav className="toc" aria-label="On this page">
      <p className="toc-title">On this page</p>
      <ol>
        {items.map((item) => (
          <li key={item.id} className={item.depth === 3 ? "toc-sub" : undefined}>
            <a href={`#${item.id}`} aria-current={item.id === active ? "location" : undefined}>
              {item.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
