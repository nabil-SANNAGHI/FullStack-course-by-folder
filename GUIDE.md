# Reader's Guide

How to set up this repository, build the PDF, and run the code from the book.
All commands are run from the repository root unless a step says otherwise.

## 1. One-time setup

You need Node.js 26 (pinned in `.nvmrc`), npm, Git, and Pandoc for the PDF.

```bash
nvm install          # reads .nvmrc and installs Node.js 26
nvm use              # run this in every new terminal
node --version       # must print v26.x
npm install          # root dependencies: React, tsx, TypeScript, ...
cd acme-orders && npm install && npm --prefix web-next ci && cd ..
```

If `node --version` prints an older version, the examples fail in confusing ways
(for example `globSync is not a function`). Run `nvm use` again.

## 2. Build the PDF

There are two ways. Both read the Markdown files under `book/` in reading order.

### Option A: HTML + Chrome (no LaTeX needed, recommended)

Needs Pandoc (`brew install pandoc`) and Google Chrome, Chromium or Microsoft Edge.

```bash
node scripts/build-pdf-html.mjs                          # whole book -> build/book.pdf
BOOK_DIR=book/02-react node scripts/build-pdf-html.mjs   # one Part -> build/02-react.pdf
npm run pdf:html                                         # same as the first line
```

Callouts (tip, warning, version note, interview, exercise) are drawn as colored boxes.
Options, set as environment variables:

- `BOOK_DIR`: the folder to include (default `book`).
- `OUT_FILE`: where to write the PDF (default `build/<folder name>.pdf`).
- `CHROME`: path to the browser, if it is not found automatically.
- `KEEP_HTML=1`: also keep the HTML file next to the PDF (handy to read in a browser).
- `HIGHLIGHT_STYLE`: code color theme (default `pygments`; also `tango`, `kate`,
  `espresso`, `zenburn`, `monochrome`, ...; list them with
  `pandoc --list-highlight-styles`). Works for Option B too.
- `TSX_LANG`: highlighter for `tsx` blocks. The default `javascriptreact` colors JSX
  tags; `typescript` colors type annotations instead (Pandoc has no full TSX one).

Code colors come from `scripts/pandoc/code-languages.lua`: the book tags fences `ts`,
`tsx` and `js`, names Pandoc's highlighter does not know, so the filter renames them
during the build. The Markdown files are not changed.

### Option B: Pandoc + LaTeX

Produces a LaTeX-typeset book. Needs a LaTeX engine; on macOS install BasicTeX in a
normal Terminal (it asks for your password), then open a new terminal:

```bash
brew install --cask basictex
bash scripts/build-pdf.sh                               # whole book -> build/book.pdf
BOOK_DIR=book/02-react OUT_FILE=build/02-react-latex.pdf bash scripts/build-pdf.sh
```

If it prints `PDF engine 'xelatex' is not installed`, use Option A.

The `build/` folder is ignored by Git, so PDFs are never committed.

## 3. Run the code examples

Every code block in the book starts with a title comment that names its file, for
example `// file: examples/2.1/first-component.tsx`. Below it the book shows the exact
command and its real output; running that command yourself prints the same thing.

### Shell notation used in the book

Lines starting with `$ ` are commands (type them without the `$`); the lines below
are their output. A few shell symbols shorten that output:

- `cmd | other` (a pipe) sends `cmd`'s output into `other` instead of the screen.
- `grep -E 'pattern'` keeps only the lines that match the pattern; `grep -o` prints
  only the matching part of each line.
- `sed -E 's/old/new/'` rewrites each line, for example to strip a duration that
  changes between runs.
- `fold -s -w 90` wraps long lines at spaces to 90 characters, to fit the page.
- `2>&1` sends error output (stream 2, stderr) to the same place as normal output
  (stream 1, stdout), so a pipe or `grep` sees both. Node.js prints uncaught errors
  and warnings on stderr.
- `> /dev/null` discards the output; `cmd > /dev/null 2>&1` discards everything.
- `echo "exit code: $?"` prints the previous command's exit code (0 means success).
- A `\` at the end of a line continues the command on the next line.

### Small examples (`examples/X.Y/`)

One folder per chapter. React examples (Part 02) are `.tsx` files run through tsx:

```bash
node --import tsx examples/2.1/first-component.tsx
```

Run them from the repository root, so the command matches the one printed in the
book. tsx and React are installed in the root `node_modules/` and the JSX setting lives
in the root `tsconfig.json`, so running from outside the repository fails.
Plain TypeScript
examples (`.mts`, Part 01) run directly: `node examples/1.1/closures.mts`.

Inside each chapter folder:

- `solutions/`: worked solutions to the chapter's exercises (the Answer Key explains
  them). Test files run with the Node test runner:
  `node --import tsx --test examples/2.1/solutions/ex-pure.test.tsx`
- `quiz/`: small programs used by the self-check quiz answers.
- `broken/`: code that fails to compile on purpose, to show a real compiler error.
  Check it with `npx tsc -p examples/2.1/broken` (errors are expected).

Next.js fixtures (a folder with its own `package.json`, such as
`examples/3.5/cache-app` or `examples/3.7/handlers-app`) have no `node_modules` in a
fresh clone. Run `npm install` once inside the fixture folder, then run its probe from
the repository root. Every Chapter 3.7 probe builds in `examples/3.7/handlers-app`
(the other 3.7 fixtures are copied into it), and stops with a message when its
`node_modules` is missing. Probes that drive Chrome need `PLAYWRIGHT_DIR` set to a
Playwright install, as the section names; the Chapter 3.8 browser scripts read the
Chrome binary from `CHROME_PATH` (default `/usr/bin/google-chrome`). The Chapter 3.8
fixture is `examples/3.8/proxy-app` (same `npm install` rule), and its probes need
`curl` and `jq`.

Chapter 3.9 uses four fixtures: `examples/3.9/meta-app`, `image-app`, `font-app` and
`i18n-app` (run `npm install` in each; the exercise tests and `ex-allow` also use
`image-app`). `probe-font.sh google` needs network access to Google Fonts; its `local`
and dead-proxy cases do not. ImageMagick is needed only to re-run `make-images.sh`, and
`bash examples/3.9/lab/gates.sh` prints the lab test totals.

Chapter 3.10 probes (`examples/3.10/probe-*.sh`) build first and stop with one line if
`CHROME_PATH` is not executable. They need Chrome, `PLAYWRIGHT_DIR` (as above), `curl` and
network access to the npm registry: the Lighthouse probes install `lighthouse@13.8.0` into
a temporary folder on each run and never into the project. `probe-lab-a.sh` works on the
real `acme-orders/web-next` (it restores `app/layout.tsx` and removes `.next` on exit);
the others use `examples/3.10/perf-app` (run `npm install` there first). Timings differ
from machine to machine.

Chapter 3.11 probes (`examples/3.11/probe-*.sh`) build `examples/3.11/deploy-app` (run
`npm install` there first) or, for `probe-lab-a.sh`, the real `acme-orders/web-next`
(it restores `next.config.ts` and removes `.next`, `.env.local`, its containers and its
images on exit). The container probes need a running Docker daemon and stop with one
line when `docker info` fails. In the sandbox that wrote the book, an egress proxy
re-signs TLS, so `npm ci` inside a build fails with `SELF_SIGNED_CERT_IN_CHAIN`. The
probes then build a base image (`acme-node-ca`: the node image plus the certificate in
`NODE_EXTRA_CA_CERTS`) and pass it with `--build-arg BASE_IMAGE=acme-node-ca`; the
Dockerfiles take it through `ARG BASE_IMAGE`. On a normal machine the variable is
unset, the probes use `node:26.14.0-bookworm-slim` and your own `docker build` needs no
argument.

Type-check all examples (except `broken/`):

```bash
npm run typecheck:examples
```

### Running the Nest examples (Chapter 5.3 on)

Node type stripping cannot run a decorated file (Section 5.3.3), so the NestJS examples
in `examples/5.3/` run through one command that compiles them with `tsc` and runs the
`.mjs` output (the compiled files go to `examples/dist/`, which git ignores):

```bash
node scripts/run-nest-example.mjs examples/5.3/hello-app.mts
```

`npm run typecheck:examples` checks them with `examples/tsconfig.nest.json`; files under
`examples/5.3/broken/` and `examples/5.3/configs/` are left out on purpose.

The decorated examples of Chapters 5.4 to 5.10 run the same way; the others are plain
`node file.mts`. Three examples need more than Node.js. The BullMQ example of Chapter 5.8 and the Redis transport example of Chapter 5.9
start a throwaway `redis-server` (7.0.15 when the book was written; install it with your
package manager) through `examples/5.8/probe-bullmq.sh` and `examples/5.9/probe-redis.sh`;
without one the book marks those runs "not run" (Section 5.8.9). Chapter 5.10's Lab B
builds a Docker image (`api-nest/Dockerfile`, Docker 29.10.2 in the book); that build
needs a daemon and is optional: the tests do not run it. The book's commands name commit ids
(for example `git diff --stat <id>`): merge the branch without squashing or rebasing, or
they stop resolving.

### The Acme Orders project (`acme-orders/`)

The app built across the chapter labs. Run its commands from inside `acme-orders/`:

```bash
cd acme-orders
npm test                    # all tests (src/ to api-express/, through tsx; then test:nest)
npm run test:compiled       # the same tests with the React Compiler enabled
npm run typecheck           # tsc for all of them, api-express and api-nest included (needs web-next `npm ci`)
npm run dev:web             # start the web app; open the URL Vite prints
npm run dev:server          # order HTTP server, port 3671; needs API_TOKEN (4.8.12)
node server/bin/serve-cluster.mts   # cluster with a restart policy (4.9.12)
node server/bin/serve-diag.mts      # server with optional diagnostics (4.10.11)
node server/bin/serve-prod.mts      # entry point with shutdown and probes (4.11.12)
node server/bin/load.mts URL        # hand-written load run (4.9.9)
docker build -f server/Dockerfile .   # the 4.11.12 image; server/deploy/pod.yaml is its pod
npm run dev:express         # the order API as an Express app (5.1); needs API_TOKEN
npm run dev:nest            # builds api-nest, then runs it (5.3 on); needs API_TOKEN
npm run build:nest          # compile api-nest with tsc into api-nest/dist (5.3.12)
npm run test:nest           # build, then run the compiled Nest tests (336 at the end of Part 05)
docker build -f api-nest/Dockerfile -t acme-orders-nest .   # the 5.10.12 image
npm run build:web           # production build into web/dist/
npm run build:web:profiling # production build with the React Profiler enabled
npm run build:core          # bundle the core (src/index.mts) into dist/core/
npm run build:types         # emit .d.mts declaration files into dist/types/
npm run bench               # cache benchmark; add -- --times for raw medians
```

Each lab in the book says which files it changes; `git log` shows the commit that
added each chapter, so `git diff <commit>~1 <commit> -- acme-orders` shows exactly what
a chapter's lab changed.

## 4. Read the book as a website

`site/` is a Next.js website that renders `book/`: navigation, search, glossary, dark
mode, copy buttons, and clickable "see Section X.Y.Z" links. It is rebuilt from the
Markdown files, so it always shows the current book.

```bash
cd site
npm install
npm run build          # builds out/ and the search index (about 10 seconds)
npm start              # open http://localhost:3000
```

`npm run dev` also works and shows book edits on reload, but search only works after a
build. To publish it, copy `site/out/` to any static host, or use the GitHub Pages
workflow; see `site/README.md` and `site/ARCHITECTURE.md`.

## 5. Book checks (for authors)

```bash
npm run check    # format: code fences, 90-character lines, callouts, figures
npm run refs     # every "see Section / Chapter / Figure" reference resolves
npm run words    # prose and code words per chapter
```

## 6. Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| `Cannot find package 'tsx'` | You are outside the repo; `cd` to the repo root |
| `Unknown file extension ".tsx"` | Add `--import tsx`; Node runs `.mts`, not `.tsx` |
| `globSync is not a function` or odd syntax errors | Wrong Node version; run `nvm use` |
| `Cannot find package 'react'` | Run `npm install` (root, and in `acme-orders/`), plus `npm --prefix web-next ci` in `acme-orders/` |
| `pandoc is not installed` | `brew install pandoc` |
| `no Chrome, Chromium or Edge found` | Install one, or set `CHROME=/path/to/browser` |
| `PDF engine 'xelatex' is not installed` | Install BasicTeX, or use Option A |
| Website: "search index is created by npm run build" | Search needs `npm run build && npm start` |
| Website build fails with a file path and message | The book breaks a format rule; fix that file |
| Timings differ from the book | Expected; the book only prints counts that never vary |
