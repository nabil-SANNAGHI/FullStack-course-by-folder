# Book website

A static Next.js 16 site that renders the course-book from `../book/`. How it works and
why: [ARCHITECTURE.md](ARCHITECTURE.md).

Requires Node.js 26 (`nvm use` in the repository root). All commands run from `site/`.

```bash
npm install
npm run dev            # http://localhost:3000, reloads book edits; no search in dev
npm run build          # static site in out/ plus the search index
npm start              # serve out/ at http://localhost:3000 (search works here)
npm test               # pipeline tests + render every section of the real book
npm run typecheck
npm run check:links    # every internal link and #anchor in out/ resolves
npm run verify         # typecheck, test, build, check:links
```

Options (environment variables): `SITE_BASE_PATH` (serve from a sub-path, for example
`/FullStack-course-by-folder`), `SITE_URL` (public origin, for the sitemap),
`SOURCE_URL` (adds "View source" links), `PORT` (for `npm start`).

Deploy: copy `out/` to any static host, or run the manual GitHub Pages workflow in
`.github/workflows/site.yml`.

Keyboard: `/` or Ctrl+K / Cmd+K opens search; arrows move; Enter opens a result.
