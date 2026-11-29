"use client";
// Remembers the last section opened and which sections were visited, per browser.
// Stored in localStorage only: nothing leaves the reader's machine.
import { useEffect } from "react";

export type LastRead = { id: string; title: string; href: string; at: number };
export const LAST_READ_KEY = "book:last-read";
export const VISITED_KEY = "book:visited";

export function readVisited(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(VISITED_KEY) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}

export function ReadingTracker({ id, title, href }: { id: string; title: string; href: string }) {
  useEffect(() => {
    try {
      const entry: LastRead = { id, title, href, at: Date.now() };
      localStorage.setItem(LAST_READ_KEY, JSON.stringify(entry));
      const visited = readVisited();
      visited.add(id);
      localStorage.setItem(VISITED_KEY, JSON.stringify([...visited]));
    } catch {
      // Storage unavailable (private mode, blocked): reading still works.
    }
  }, [id, title, href]);
  return null;
}
