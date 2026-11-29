# Book website: architecture

A Next.js 16 website that renders the course-book from the Markdown files in
`../book/`. The book stays the single source of truth: the site never copies or edits
it, and the PDF scripts and the site read the same files.

## 1. Goals and constraints

| Goal | How the design meets it |
| --- | --- |
| The book's files are the only source | The site reads `book/`, `course/outline.md` and `course/glossary.md` at build time |
| Rendering is faithful to the book's conventions | Custom remark/rehype plugins for callouts, figures, code titles, terminal output, cross-references |
| Fast, cheap, host anywhere | Fully static export (`output: "export"`): plain HTML/CSS/JS in `out/` |
| Code reads like an IDE | Shiki (VS Code's TextMate grammars) at build time: real TSX highlighting, no highlighter in the browser |
| Readers find things | Pagefind full-text search, chunked and loaded only when a reader opens search |
| Broken content fails the build | Validation in the content layer, tests over the real book, a link checker over `out/` |
| Accessible and responsive | Semantic HTML, landmarks, skip link, keyboard search, `aria-current`, works from 320px wide |
| Safe | No raw HTML from Markdown is ever injected; stray HTML is shown as text |

Non-goals: comments, accounts, server-side features. A static book does not need a
server, so it does not have one.

## 2. Overview

```diagram
 build time                                                   browser
 ----------                                                   -------
 book/**/*.md ----+
 course/outline.md+--> lib/content.ts  (index, validation)
 course/glossary.md       |
                          v
                  lib/markdown/pipeline.ts
   preprocess -> remark-parse -> remark-gfm -> remarkBook -> remark-rehype
   -> rehype-slug -> rehypeCrossRefs            (hast tree + toc + token CSS)
                          |
                          v
                  lib/markdown/render.tsx  (hast -> React, book components)
                          |
                          v
   app/ routes (Server Components, generateStaticParams) --next build-->  out/*.html
                                                                          |
                          pagefind --site out ---------------------->  out/pagefind/
                                                                          |
                                                    static host  <--------+
                                                    (any CDN, GitHub Pages, S3, nginx)
```

## 3. Routes

| URL | File | Content |
| --- | --- | --- |
| `/` | `app/page.tsx` | Title, continue reading, stats, the full course roadmap (planned chapters greyed) |
| `/book/2-1/` | `app/book/[chapter]/page.tsx` | Chapter contents: sections, kinds, reading time |
| `/book/2-1/04-props-and-children/` | `app/book/[chapter]/[section]/page.tsx` | One section: the reading page |
| `/glossary/` | `app/glossary/page.tsx` | Every defined term, filterable, linked to its section |
| `/sitemap.xml` | `app/sitemap.ts` | All pages (needs `SITE_URL`) |
| anything else | `app/not-found.tsx` | `out/404.html` |

URL rules, and why:

- One page per section, matching one file per section in `book/`. Sections are 1,000 to
  2,000 words: a good reading unit, small pages, precise search results.
- Chapter segments use dashes (`2-1`), never dots. `next/link` and some static hosts
  treat `/book/2.1` as a file with extension `.1` and drop the trailing slash; the
  link checker caught 1,989 such broken links in the first build.
- `trailingSlash: true`: every page is `.../index.html`, which every static host serves.
- `dynamicParams = false`: only sections that exist at build time have pages.

## 4. Content layer (`lib/content.ts`, `lib/outline.ts`, `lib/glossary.ts`)

`loadBook()` builds the index once per build worker:

- Parts and planned chapters come from `course/outline.md`, so the home page shows the
  whole course and marks what is published.
- Sections come from file names (`2.1.04-props-and-children.md`), sorted naturally
  (2.1.9 before 2.1.10, 2.9 before 2.10).
- Titles come from the headings: `# Chapter 2.1 — Title` and `## 2.1.4 Title`.
- Section kinds (lab, clinic, quiz, answer key, ...) come from the outline's
  parenthetical, and drive the badges.
- Figures are indexed by caption, so "Figure 2.1.1" links to the right page and anchor.

It throws, failing the build, with the file path, when a file name is malformed, a
heading number disagrees with its file name, a file has two `##` headings, a
`# Chapter` heading is outside the chapter's first file, a section or figure number is
duplicated, or a written chapter is missing from the outline.

In development the index is rebuilt per request, so editing `book/` shows on reload.

## 5. Markdown pipeline (`lib/markdown/`)

| Step | Module | What it does |
| --- | --- | --- |
| 1 | `preprocess.ts` | Pandoc callout fences (`::: tip` ... `:::`) outside code become marker comments; unknown, nested or unclosed callouts fail with file and line |
| 2 | remark-parse, remark-gfm | CommonMark plus tables and autolinks |
| 3 | `remarkBook` in `book-plugins.ts` | Drops the chapter/section headings (the page renders them); `###` becomes `h2`; groups callouts into `<aside>`; wraps a diagram plus its `Figure X.Y.Z:` caption in `<figure id="figure-x-y-z">`; turns any other raw HTML into text |
| 4 | `highlight.ts` | Code blocks: extracts the `// file:` / `// excerpt:` title line into a header, highlights with Shiki (both themes), marks `$ command` lines in output blocks |
| 5 | remark-rehype, rehype-slug | HTML tree with heading ids |
| 6 | `rehypeCrossRefs` | "Section 2.4.3", "Sections 2.1.2 to 2.1.6", "Chapter 2.2", "Figure 2.1.1", "Part 03" become links; planned-but-unwritten targets get a "not published yet" marker; never inside code or headings |
| 7 | `render.tsx` | hast to React elements with `hast-util-to-jsx-runtime`; book elements map to components |

Why hast to React, not an HTML string: code blocks get a client `CopyButton`, internal
links become `next/link`, and nothing is passed through `dangerouslySetInnerHTML`.

Why marker comments, not `remark-directive`: directive syntax also parses inline
`:name` text, which technical prose contains; the book's callouts are only ever block
fences, so a fence-aware line pass is exact and cannot misfire.

### Code highlighting and size

Shiki emits both themes per token as an inline style (about 45 bytes, thousands of
times per page, and again in the React payload). The whole book uses about 10 color
pairs, so each pair becomes a class (`c-d73a49-f97583`) and the page carries a small
`<style>` with only the rules it uses, for light, dark and "follow the OS". The
heaviest page (a lab with 5,461 tokens) went from 1.40 MB to 1.04 MB raw; it is 97 KB
gzipped. A typical section is about 20 KB gzipped.

## 6. Components

Server components (no JavaScript shipped): `Sidebar`, `PrevNext`, `prose.tsx`
(`Callout`, `CodeBlock`, `TableWrap`, `Heading`, `BookLink`), all pages.

Client components, each small and single-purpose:

| Component | Why it needs the browser |
| --- | --- |
| `SearchDialog` | Pagefind, keyboard shortcuts (`/`, Ctrl+K, arrows, Enter), native `<dialog>` |
| `ThemeToggle` | Auto / light / dark, stored in localStorage; an inline script applies it before first paint (no flash) |
| `CopyButton` | Clipboard API; terminal blocks copy only the commands, without `$ ` and output |
| `Toc` | Highlights the heading being read |
| `ActiveIntoView` | Scrolls only the sidebar to the current section (never the page, which would break `#anchors`) |
| `ReadingTracker`, `ContinueReading` | "Continue: 2.4.3 ..." and progress on the home page, from localStorage only |
| `GlossaryFilter` | Filters the server-rendered glossary in place |

Every localStorage access is wrapped in try/catch: private windows and blocked storage
must not break reading.

## 7. Search

`npm run build` runs `pagefind --site out` after `next build`. Only the article
(`data-pagefind-body`) is indexed; navigation, breadcrumbs and code blocks
(`data-pagefind-ignore`) are not, so results point to prose. Results link to the
nearest heading (`/book/2-10/04-usememo-usecallback/#common-mistakes`). The index is
about 1.4 MB in total but split into chunks; a query downloads a few small ones.
Excerpts are reduced to text plus `<mark>` before display.

Search exists only in a built site (`npm run build && npm start`); `npm run dev` shows
a message explaining that.

## 8. Styling

One global stylesheet, `app/globals.css`, organised by area (tokens, header, reader
layout, sidebar, prose, code, callouts, tables, toc, home, glossary, search, print).
Color tokens are CSS variables with a dark set used when the OS prefers dark (unless
the reader chose light) or the reader chose dark. System font stacks: no web-font
download, no layout shift, builds work offline.

Layout: sidebar, article (50rem, wide enough for the book's 90-character code lines),
"On this page" column above 1240px; the toc column hides below 1240px; below 900px the
sidebar becomes a collapsed `<details>` above the article. Print styles hide navigation
and wrap code.

## 9. Quality gates

| Command | Checks |
| --- | --- |
| `npm test` | Pipeline unit tests, plus every one of the book's sections rendered with zero warnings, unique heading ids, every cross-reference resolved |
| `npm run typecheck` | `next typegen` (route types for `PageProps`) then `tsc` |
| `npm run build` | Content validation, static generation, search index |
| `npm run check:links` | Every internal `href`/`src` in `out/` exists, every `#fragment` exists on its page |
| `npm run verify` | All of the above, in order |

The tests found a real book bug on their first run: Section 2.5.10 had
`<TenantProvider>` and `<Disclosure>` in prose, outside code spans. Both Pandoc and the
browser treat them as HTML tags, so the PDF silently lost them. The book was fixed.

## 10. Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `SITE_BASE_PATH` | empty | Serve from a sub-path, for example `/FullStack-course-by-folder` on GitHub Pages |
| `SITE_URL` | `http://localhost:3000` | Public origin for the sitemap and metadata |
| `SOURCE_URL` | none | For example `https://github.com/<owner>/<repo>/blob/main`; adds "View source" links on sections and code titles |
| `REPO_ROOT` | `..` | Where `book/` and `course/` live |

## 11. Deployment

The output is static, so any host works: copy `out/` to it. The workflow
`.github/workflows/site.yml` builds, verifies and deploys to GitHub Pages; it runs
only when started by hand (Actions tab, "Run workflow"). Enable Pages with source
"GitHub Actions" in the repository settings first.

For a custom domain at the root, leave `SITE_BASE_PATH` empty. Recommended host
headers (static hosts set them in their own config, not in Next.js):
`Cache-Control: public, max-age=31536000, immutable` for `/_next/static/*` and
`/pagefind/*`, a short max-age for HTML.

## 12. Decisions and trade-offs

- **Static export over a server.** The content changes only when the book is
  rebuilt. Trade-off: no on-demand features; none are needed.
- **One section per page over one chapter per page.** Chapters are about 7,000 words
  plus code (up to 1 MB of HTML); sections load fast and make precise links. Trade-off:
  more clicks; prev/next links and the sidebar make them cheap.
- **Shiki at build time over a client highlighter.** No highlighter JavaScript in
  the browser, correct TSX. Trade-off: larger HTML, reduced by the class mapping.
- **Pagefind over an in-memory index (MiniSearch, Fuse).** Pagefind loads only the
  chunks a query needs; a full in-memory index of the book would be several MB.
  Trade-off: search needs a build step.
- **App Router payload.** Each page also carries its React Server Component payload
  (used for client-side navigation and hydration), roughly doubling raw HTML size.
  Accepted: gzip removes most of it, and navigation between sections stays instant.
