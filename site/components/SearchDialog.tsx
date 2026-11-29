"use client";
// Full-text search over the whole book with Pagefind. The index is built after
// `next build` (npm run build) into out/pagefind/ and loaded only when the dialog
// first opens, so pages ship no search code until a reader searches.
// Shortcuts: Ctrl+K / Cmd+K or "/" open the dialog; arrow keys move; Enter opens.
import { useCallback, useEffect, useRef, useState } from "react";

type SubResult = { title: string; url: string; excerpt: string };
type ResultData = { url: string; meta: { title?: string }; excerpt: string; sub_results?: SubResult[] };
type Pagefind = {
  options: (o: Record<string, unknown>) => Promise<void>;
  debouncedSearch: (q: string) => Promise<{ results: { id: string; data: () => Promise<ResultData> }[] } | null>;
};
type Hit = { key: string; title: string; section: string; url: string; excerpt: string };

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
let pagefind: Promise<Pagefind> | null = null;

function loadPagefind() {
  pagefind ??= (async () => {
    const url = `${BASE}/pagefind/pagefind.js`;
    const module = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url)) as Pagefind;
    await module.options({ baseUrl: `${BASE}/`, excerptLength: 24 });
    return module;
  })();
  pagefind.catch(() => {
    pagefind = null;
  });
  return pagefind;
}

// Pagefind excerpts are escaped text plus <mark> tags. Keep only <mark>.
function safeExcerpt(html: string) {
  return html.replace(/<(?!\/?mark>)[^>]*>/g, "");
}

export function SearchDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [active, setActive] = useState(0);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "unavailable">("idle");

  const open = useCallback(() => {
    dialog.current?.showModal();
    input.current?.select();
    setStatus((s) => (s === "idle" ? "loading" : s));
    loadPagefind().then(
      () => setStatus("ready"),
      () => setStatus("unavailable"),
    );
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      const typing = target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
      if ((event.key === "k" && (event.metaKey || event.ctrlKey)) || (event.key === "/" && !typing)) {
        event.preventDefault();
        open();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (status !== "ready") return;
    let current = true;
    const q = query.trim();
    if (!q) {
      setHits([]);
      return;
    }
    (async () => {
      const search = await (await loadPagefind()).debouncedSearch(q);
      if (!search || !current) return; // superseded by a newer query
      const data = await Promise.all(search.results.slice(0, 12).map((r) => r.data()));
      if (!current) return;
      const next: Hit[] = [];
      for (const page of data) {
        const title = page.meta.title ?? page.url;
        const subs = (page.sub_results ?? []).slice(0, 3);
        if (subs.length === 0) {
          next.push({ key: page.url, title, section: "", url: page.url, excerpt: safeExcerpt(page.excerpt) });
        }
        for (const sub of subs) {
          const section = sub.title === title ? "" : sub.title;
          next.push({ key: sub.url, title, section, url: sub.url, excerpt: safeExcerpt(sub.excerpt) });
        }
      }
      setHits(next);
      setActive(0);
    })();
    return () => {
      current = false;
    };
  }, [query, status]);

  function onInputKey(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((a) => Math.min(a + 1, hits.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (event.key === "Enter" && hits[active]) {
      event.preventDefault();
      window.location.assign(hits[active].url);
    }
  }

  return (
    <>
      <button type="button" className="nav-button search-button" onClick={open} aria-haspopup="dialog">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="m11 11 3.5 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <span className="nav-button-label">Search</span>
        <kbd className="search-kbd">/</kbd>
      </button>
      <dialog
        ref={dialog}
        className="search-dialog"
        aria-label="Search the book"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close(); // backdrop click
        }}
      >
        <div className="search-panel">
          <div className="search-field">
            <input
              ref={input}
              type="search"
              placeholder="Search the book: useEffect, stale closure, tenant..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onInputKey}
              aria-label="Search the book"
              aria-controls="search-results"
              aria-activedescendant={hits[active] ? `hit-${active}` : undefined}
              autoComplete="off"
              spellCheck={false}
            />
            <button type="button" className="search-close" onClick={() => dialog.current?.close()}>
              Esc
            </button>
          </div>
          {status === "unavailable" && (
            <p className="search-note">
              The search index is created by <code>npm run build</code>. Run{" "}
              <code>npm run build &amp;&amp; npm start</code> to search locally.
            </p>
          )}
          {status === "loading" && <p className="search-note">Loading the index...</p>}
          {status === "ready" && query.trim() && hits.length === 0 && (
            <p className="search-note">No results for &ldquo;{query.trim()}&rdquo;.</p>
          )}
          <ul id="search-results" className="search-results" role="listbox" aria-label="Results">
            {hits.map((hit, i) => (
              <li key={hit.key} id={`hit-${i}`} role="option" aria-selected={i === active}>
                <a href={hit.url} onMouseEnter={() => setActive(i)}>
                  <span className="hit-title">
                    {hit.title}
                    {hit.section && <span className="hit-section"> › {hit.section}</span>}
                  </span>
                  <span className="hit-excerpt" dangerouslySetInnerHTML={{ __html: hit.excerpt }} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}
