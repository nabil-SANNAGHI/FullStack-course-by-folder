# Chapter 3.11 — Deployment, Self-Hosting & Production Security

Status: approved (automatic, 2026-12-16)

Part: 03. Prerequisites: 3.10 (the app is measured; `next build` then `next start`;
3.10.5 build report and chunk sizes), 3.8 (`proxy.ts`, its `matcher`, early-return
responses; 3.8.2, 3.8.3, 3.8.5), 3.7 (`/api/health`, `connection()`, the shared
singleton; 3.7.5, 3.7.10), 3.5 and 3.6 (Cache Components, `"use cache"`, `cacheTag`,
`updateTag`, `"use cache: remote"` named in 3.5.3; 3.5.3, 3.5.7, 3.6.11), 3.4.7 (static
shell, dynamic hole), 3.2.3 to 3.2.6 (Server and Client Component boundary,
serialization, request-time APIs), 3.9.7 (the image optimizer). Outside Part 03: 1.12.7
and 1.12.8 (trust boundary, Zod `safeParse`), 1.8.7 (bundle, chunk). Forward only (one
sentence each, no teaching): Chapter 4.11 (graceful shutdown, health checks, containers
in Node.js depth), Chapter 4.8 (configuration), Chapter 8.3 (CSP in depth, XSS), Chapter
8.11 (secrets management), Chapter 8.12 (supply chain), Chapter 9.3 (reverse proxies, load
balancers, CDNs), Chapter 9.7 (observability), Chapter 9.9 (budgets in CI).

## Scope

What it takes to run the storefront for real: `next build` and `next start` as the
production server and what that server does itself (pages, static files, the image
optimizer, Proxy); output file tracing and the `standalone` output (a self-contained
folder that runs with `node server.js`); a multi-stage Docker build for it (image,
container, layer, build stage, `.dockerignore`, a non-root user, a health check, a
read-only filesystem); build-time versus run-time environment variables (`NEXT_PUBLIC_`
inlining, `connection()`, `.env*` files, build arguments versus build secrets); keeping
secrets out of the browser (`server-only`, the `NEXT_PUBLIC_` prefix, taint, a Data
Access Layer) and failing early when configuration is wrong (`instrumentation.ts`,
`register`, a Zod schema); security headers through `headers()` in `next.config.ts` and
through Proxy, and what each reaches; Content Security Policy and why a per-request
nonce does not fit Cache Components; where the server cache lives (`cacheMaxMemorySize`,
`cacheHandlers`, the `remote` handler) and what several instances change (build ID,
`deploymentId`, the Server Actions encryption key, a reverse proxy that buffers a
stream). It closes Part 03 with two labs on `acme-orders/web-next`.

Out of scope, named in one sentence at most: Kubernetes and any orchestrator, TLS
termination and certificates, CDNs and edge caching (Chapter 9.3), `output: "export"`
(static export) and adapters (the shipped `deploying.md` names them; Vercel and other
platforms are not run), Windows, rootless or ARM Docker, the Edge runtime,
`next dev`, secrets managers and rotation (Chapter 8.11), supply-chain checks (Chapter
8.12), logs, metrics and traces (Chapter 9.7), `after()` draining on shutdown (stated by
the shipped doc, not run), `experimental.sri` as a solution (run once, it does not solve
the problem; see fact 16), HSTS `preload`, real attacks. No claim about a hosting
provider, price, cold start or throughput.

## Verified facts already in hand

Every item below was run on 2026-12-16 against scratch copies of `acme-orders/web-next`
at the state after 3.10 (Next.js 16.4.6 with Turbopack, Node.js 26.14.0, `cacheComponents`
and `partialPrefetching` true, `proxy.ts` present; `cd acme-orders && npm test` 299 pass
before any change; `node scripts/check-book.mjs` 460 files, no problems). Scratch copies
(all outside the repo, real copies of the sources with `node_modules` hard-linked by
`cp -al`; one variant per question): `wn` (unchanged), `sa` (`output: "standalone"`),
`ev` (env variants), `hd` (`headers()`), `px` (Proxy header), `ns` (nonce in Proxy), `cs`
(static CSP variants), `lb` (the lab's `headers.ts`), `so` (`server-only` and prefix),
`ta` (taint), `ins` (`register`), `tr` (tracing), `ch`, `cd`, `rm` (cache handlers),
`st` (a streaming route), `dp` (deployment ID). **One scratch bug taught a lesson:** the
first `wn` copy had `node_modules/node_modules` (a `tar` exclude that did not match
followed by `cp -al` into an existing folder), and that made `next build` write a broken
standalone folder (`node_modules/node_modules/next`, `server.js` could not find
`next/dist/server/next.js`). The lab's real tree does not have it; a Section 3.11.3 sentence
says "if `node_modules/next` is missing in the output, look for a doubled `node_modules`
in the project first". **Docker:** `docker --version` is 29.9.3 and the client existed,
but the daemon did not run (`failed to connect to the docker API at
unix:///var/run/docker.sock`). `dockerd --data-root <dir> --exec-root <dir> -H
unix://<dir>/d.sock` started in 3 s as root, pulled `node:26.14.0-bookworm-slim` and
`nginx:stable-alpine` through the egress proxy (one 429 on a retry), built and ran images.
So every Docker fact below is a real run, with `DOCKER_HOST` pointing at that private
socket; the book says how the daemon was started and that a reader's Docker Desktop or
service needs none of it. nextjs.org, web.dev and github.com were not fetched (403 in
earlier chapters; not retried); docs facts come from
`acme-orders/web-next/node_modules/next/dist/docs/01-app/`. The section writers re-run
each item into a saved file and replace any number that differs; every timing is a
machine-dependent observation. None of this is book text yet.

1. Baseline. `npm run build` in an unchanged copy: `▲ Next.js 16.4.6 (Turbopack)`,
   compiled in 4.8 s, 9.75 s wall, route table `◐ /`, `◐ /_not-found`, `ƒ /api/health`,
   `ƒ /api/orders`, `○ /api/products 1m 1h`, `ƒ /api/products/[sku]`, `◐ /backoffice`,
   `◐ /backoffice/publish`, `◐ /cart`, `◐ /catalog 1m 1h`, `/catalog/[sku]` with its `◐`
   parent line, `ƒ /catalog/[sku]/opengraph-image-14t1q6`, `○ /robots.txt`, `◐ /sign-in`,
   `ƒ /sitemap.xml`, `◐ /staff/orders`, `ƒ Proxy (Middleware)` (identical to 3.9.11 and
   3.10.5). `acme-orders/web-next/node_modules` is 378 MB (24 top-level entries), the
   built `.next` 64 MB, `public` 164 KB, `.next/static` 836 KB.
2. `standalone`. With `output: "standalone"` the build is 8.9 s wall and `.next/standalone`
   is **46 MB, 1,476 files**, with `server.js`, `package.json`, `.next/` (manifests and
   `server/`) and a `node_modules` of eleven packages: `@img`, `@next`, `@swc`,
   `client-only`, `detect-libc`, `next` (21 MB), `react`, `react-dom`, `semver`, `sharp`,
   `styled-jsx`. `zod` is not there (Turbopack inlines it into the server chunks). `server.js`
   starts with `performance.mark('next-start')`, reads `PORT` (default 3000) and `HOSTNAME`
   (default `0.0.0.0`), calls `process.chdir(__dirname)` and embeds the serialized config.
   `.next/standalone` has no `public` and no `.next/static`; the shipped `output.md` says so and
   gives `cp -r public .next/standalone/ && cp -r .next/static .next/standalone/.next/`.
3. Run by hand (port 3501). Copy `.next/standalone/.` to a temp dir, `public` into it and
   `.next/static` to `.next/static`, run `PORT=3501 HOSTNAME=127.0.0.1 node server.js`: log
   `▲ Next.js 16.4.6 / Local: http://127.0.0.1:3501 / ✓ Ready in 0ms`; `/api/health` 200
   (65 bytes), `/catalog` 200 (18,965), `/catalog/tea-01` 200 (24,981),
   `/products/tea-01.jpg` 200 (52,271), `/robots.txt` 200, `/nope` 404 (11,608); a chunk 200
   with `Cache-Control: public, max-age=31536000, immutable`; `/_next/image?...w=640` 200
   `image/jpeg` 2,815 bytes (`sharp` is in the folder); `/catalog` keeps `x-nextjs-prerender:
   1`, `Cache-Control: private, no-cache, no-store...` and `X-Powered-By: Next.js`. Without
   the copies (port 3502): a chunk 404, `/products/tea-01.jpg` 404, the image optimizer 404 for
   a `public` file, `/catalog` still 200 (an unstyled page that never hydrates).
4. Output tracing. `.next/next-server.js.nft.json` lists 1,205 files (keys `files`,
   `fileHashes`, `symlinks`, `version`; paths relative to `.next/`). `next build --debug` adds
   only a `Redirect` block of 7 lines (the trailing-slash redirect) to the output; it prints
   no trace. A route's trace is `.next/server/app/api/terms/route.js.nft.json`. In a scratch
   route: `readFile(path.join(process.cwd(), "data", "terms.txt"))` traces 112 files and one
   data file; `path.join(process.cwd(), "data", `${name}.txt`)` traces the three files of
   `data/`; `path.join(process.cwd(), ...parts)` with `parts` from an env variable gives
   `Turbopack build encountered 1 warning: Warning: Dynamic filesystem access causes
   tracing of the whole project` (with the line and a caret), 195 files in the route trace,
   and a standalone folder of 1,569 files that contains `app/`, `src/`, `test/`, `scripts/`,
   `proxy.ts`, `next.config.ts`, `tsconfig.json` and `package-lock.json` (47 MB: the size
   barely moves, the content is the problem). `outputFileTracingExcludes: { "/*":
   ["./test/**/*", "./scripts/**/*", "./package-lock.json"] }` removes those three (1,559
   files) and leaves `app/` and `src/`. (`outputFileTracingIncludes` was not needed to show a
   miss: every attempt to make a file untraced traced it; the book does not claim a miss.)
5. Image. Dockerfile (Section 3.11.3): `ARG NODE_VERSION=26.14.0`, `ARG
   BASE_IMAGE=node:${NODE_VERSION}-bookworm-slim`, stages `deps` (`npm ci`), `build`
   (`COPY --from=deps`, `COPY . .`, `npm run build`), `runner` (`ENV NODE_ENV=production
   NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0`, three `COPY --chown=node:node`,
   `USER node`, `EXPOSE 3000`, `CMD ["node", "server.js"]`). `node:26.14.0-bookworm-slim`
   is Node v26.14.0, npm 11.21.3, Debian 12.15, user `node` uid 1000, digest
   `sha256:c54438ba...`; `node:26-bookworm-slim` pulled the same day is **v26.15.0**, so a
   floating tag does not match versions.md. Cold build 20.9 s (pull excluded); image size
   (docker `Size`) 415 MB; layers: base 355 MB, standalone 47.7 MB, static 868 kB, public
   176 kB. The single-stage comparison (`COPY . .`, `npm ci && npm run build`, `CMD npm
   start`) is 1.22 GB. Warm rebuild after changing one source line: the `deps` stage and
   `npm ci` are `CACHED`, the `build` step re-runs (7.6 s). Container: `docker run -p
   127.0.0.1:3503:3000`: `/api/health`, `/catalog`, `/catalog/tea-01`, the image 200;
   `docker exec id` is `uid=1000(node)`; `docker stats` 63 MiB (single-stage 90 MiB);
   `docker stop` 0.22 s exit code 143 (single-stage `npm start`: 0.72 s, exit code 1).
   `docker exec ps` fails (`ps` is not in the slim image): say so when a section needs a
   process list.
6. Container clinic runs. (a) `-e HOSTNAME=localhost`: from the host 000 (no answer), from
   inside the container `fetch("http://127.0.0.1:3000/api/health")` 200; with `0.0.0.0` both
   200. (b) `--read-only --cap-drop ALL --security-opt no-new-privileges`: pages and images
   answer 200 but the log shows `Failed to update prerender cache for /catalog Error: ENOENT:
   no such file or directory, mkdir '/app/.next/server/route-cache'` and `unhandledRejection
   ... mkdir '/app/.next/cache'` and `Failed to write image to cache`; with `--tmpfs
   /app/.next/cache:uid=1000,gid=1000 --tmpfs /app/.next/server/route-cache:uid=1000,gid=1000`
   0 error lines and `touch /app/x` fails (`Read-only file system`). (c) a Docker
   `--health-cmd` with `node -e "fetch(...)"` against `/api/health` reports `healthy`
   within 5 s. (d) `.dockerignore`: `COPY . .` build context 469.66 MB without, 4.26 kB
   with (the folder had `node_modules` and `.next`); with `.env.local` in the folder and no
   `.dockerignore`, `docker run <image> cat .env.local` prints the secret from the image's
   `COPY . .` layer; with the `.dockerignore`, `No such file or directory`. (e) A build
   `ARG REGISTRY_TOKEN=tok_abcdef` appears in `docker history --no-trunc` (three lines
   carry it); `RUN --mount=type=secret,id=npm_token` (BuildKit, `--secret id=npm_token,
   src=tok.txt`) read the 9-byte file during the build and its value occurred 0 times in
   `docker history`, and `/run/secrets` does not exist in the container.
7. Build time versus run time (`ev`, build with `GREETING=build-a NEXT_PUBLIC_LABEL=
   label-a`, then `next` standalone started with other values): the Server Component line
   read before `await connection()` rendered `build-a` in both runs (it is in the prerendered
   `.next/server/app/env-probe.html` and in the `.rsc` segments), the line after `await
   connection()` followed the process (`run-b`, then `run-c`), and the Client Component
   `process.env.NEXT_PUBLIC_LABEL` stayed `label-a` in both runs (the string is in
   `.next/static/chunks/10kxyqpzfbbdj.js`). A `.env.local` is read by `next build`
   (`- Environments: .env.local`), is not in `.next/standalone`, and the standalone
   server read it from its working directory when a copy was put there (`{"secret":
   "s3cret-from-dotenv"}`), and returned `{"secret":null}` without it.
8. `server-only` and the prefix (`so`). A `src/shop/paymentKey.ts` with `import
   "server-only"` imported by a `"use client"` file fails `next build`: "Turbopack build
   failed with 2 errors", the first `You're importing a module that depends on
   "server-only". This API is only available in Server Components in the App Router, but you
   are using it in the Pages Router.` (the Pages Router wording is the message's, this is an
   App Router project; quote it as printed and say it misleads), the second `'server-only'
   cannot be imported from a Client Component module ... It should only be used from a
   Server Component.`, each with an `Import traces:` block (Client Component Browser, and
   Client Component SSR). No `server-only` package is installed in `node_modules` (the
   shipped `data-security.md` says Next.js handles the import itself); `tsc --noEmit` passes.
   Without the import, `process.env.PAYMENT_KEY` in a Client Component builds (`✓ Compiled`)
   and the browser value is `"unset"` (0 chunks contain the secret, 0 server files); with
   `NEXT_PUBLIC_PAYMENT_KEY` the value is inlined (1 chunk contains it:
   `.next/static/chunks/296du51dppqd5.js`). **The Part plan's "probed `next build` failure when
   the secret leaks" is true only with `server-only`**; the other two outcomes are the
   teaching.
9. Taint (`ta`). `experimental: { taint: true }` builds (`✓ taint` in the experiments line)
   and `import { experimental_taintUniqueValue } from "react"` type-checks. Tainting `key`
   (`taintUniqueValue(message, process, key)`) and passing it as a prop to a Client Component
   gives HTTP 200 (the stream had started; the page content sits in `<Suspense>`), 0
   occurrences of the value in the HTML, and a server log `⨯ Error: Do not pass the payment key
   to the client.` with a `digest`. The shipped `taint.md` marks it `version: experimental`
   and warns it must not be the only mechanism; both go in a `::: version` box. A blocking
   route (`await connection()` outside `<Suspense>`) fails the build first: use
   `<Suspense>` as 3.4.7 teaches.
10. Fail early (`ins`). `instrumentation.ts` at the project root exporting `register()`
    that calls `readEnv(process.env)` (a Zod object schema: `SESSION_SECRET` min 32 chars,
    `PAYMENT_KEY` starts with `sk_`) when `process.env.NEXT_RUNTIME === "nodejs"`: `next
    build` passes without the variables; `next start` with no variables prints `Failed to
    prepare server Error: An error occurred while loading instrumentation hook: Invalid
    environment: SESSION_SECRET, PAYMENT_KEY` (the message names the variables, not the
    values) and `⨯ Failed to preload entries`, **but the process stays alive and `/api/health`
    answers 500** (checked with `ps -p` and curl); with a valid environment the log shows
    `register: environment ok` and health is 200. "Fail fast" therefore needs the health
    check to turn into a restart; the process does not exit by itself.
11. Headers (`hd`, `px`). `async headers() { return [{ source: "/:path*", headers:
    [...] }] }` with `Strict-Transport-Security: max-age=63072000; includeSubDomains`,
    `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
    `X-Frame-Options: DENY` is on every response kind checked: `/catalog` (`◐`),
    `/api/health` (`ƒ`), `/products/tea-01.jpg`, a `/_next/static` chunk, the image
    optimizer URL, a 404, `/robots.txt`, **and the proxy's own `400` (POST `/api/orders` with
    no key) and `302` (`/backoffice`)**. `poweredByHeader: false` removes `X-Powered-By`
    (shipped `poweredByHeader.md`; it is on a default build, fact 3). Setting
    `Referrer-Policy` in `proxy.ts` on `NextResponse.next(...)` reaches `/catalog`,
    `/api/health`, `/products/tea-01.jpg`, `/nope`, `/robots.txt` and **not** a `/_next/static`
    chunk or `/_next/image` (the matcher of 3.8.3 excludes them), and not the proxy's own
    `400` and `302` (they return before the line). HSTS over plain HTTP: the header is
    present on the loopback answers; whether a browser ignores it over HTTP is the
    specification's rule, not run (unverified).
12. CSP, nonce (`ns`; the shipped `content-security-policy.md` recipe in `proxy.ts`:
    `Buffer.from(crypto.randomUUID()).toString("base64")`, `script-src 'self' 'nonce-...'
    'strict-dynamic'`, request header `x-nonce`, response header). Routes stay `◐`
    (`/catalog 1m 1h`) and `x-nextjs-prerender: 1`. The `/catalog` HTML has 26 `<script>`
    tags, **14 with a `nonce` attribute and 12 without** (ten `async` chunk scripts,
    the one `noModule` script and one inline script of the static shell have none; the
    streamed scripts have it). Chrome 158
    through Playwright (`csp.mjs`): 12 console messages `Loading the script '.../_next/static/
    chunks/1pcw6gskne7pf.js' violates the following Content Security Policy directive:
    "script-src ..."`, and the page is **not interactive** ("Refresh prices" never updates).
    The shipped doc says this combination is unsupported ("Partial Prerendering (PPR) is
    incompatible with nonce-based CSP since static shell scripts won't have access to the
    nonce"), so the run confirms the doc.
13. CSP, no nonce (`cs`), set through `headers()`: `script-src 'self' 'unsafe-inline'`
    (the shipped "Without Nonces" recipe): 0 CSP messages and "Refresh prices" works;
    `script-src 'self'` (no inline): 14 `Executing inline script violates ...` messages and the page
    is not interactive; `experimental.sri: { algorithm: "sha256" }` adds `integrity="sha256-..."`
    attributes (build prints `· sri` under experiments) and with `script-src 'self'` the same
    14 inline-script violations remain (interactivity line was not captured: rerun and
    print it); `Content-Security-Policy-Report-Only` with `script-src 'self'`: the 14 messages
    are console `info`, nothing is blocked and the page is interactive. The lab's policy
    (`src/security/headers.ts`: `default-src 'self'`, `script-src 'self' 'unsafe-inline'`
    plus `'unsafe-eval'` only in development, `style-src 'self' 'unsafe-inline'`, `img-src
    'self' blob: data:`, `font-src 'self'`, `object-src 'none'`, `base-uri 'self'`,
    `form-action 'self'`, `frame-ancestors 'none'`) gives 0 CSP messages on `/catalog`,
    `/catalog/tea-01`, `/cart`, `/sign-in`, and "Refresh prices" works.
14. Lab type-check trap. A `next.config.ts` that imports `./src/security/headers.ts`
    builds the config (`--experimental-next-config-strip-types`) but `next build` then stops
    at `Running TypeScript ... next.config.ts(2,33): error TS5097: An import path can only
    end with a '.ts' extension when 'allowImportingTsExtensions' is enabled. Failed to type
    check.` (and `tsc -p web-next` shows the same). Adding `"allowImportingTsExtensions":
    true` to `web-next/tsconfig.json` (the root `acme-orders/tsconfig.json` already has it)
    fixes both. `next start` with `output: "standalone"` in the config starts normally
    (no warning in 16.4.6).
15. Smoke script (`scripts/probe.sh <base-url>`, ten checks: health 200, `/catalog` 200,
    `/nope` 404, a chunk 200, the chunk is `immutable`, the image optimizer 200, CSP on a
    page, HSTS on a page, `nosniff` on a chunk, no `X-Powered-By`): all ten `ok` against
    the lab build under `next start` (exit 0); against the standalone of fact 3 (no headers
    config) the first six are `ok` and the last four `FAIL` (exit 1).
16. Cache storage (`ch`, `cd`, `rm`; a `getStamp()` with `"use cache"`, `cacheTag("products")`,
    `cacheLife("hours")` returning `${process.pid}@${ISO time}`; a probe route
    `/api/stamp` after `await connection()`; a probe-only route `POST /api/revalidate`
    calling `revalidateTag("products", { expire: 0 })`). `cacheMaxMemorySize: 0`: three
    requests, three different times (`19:46:03.457`, `.473`, `.484`); `1024` and `50 * 1024
    * 1024` (the shipped default): the same time three times. `cacheHandlers: { default:
    <path to a .cjs> }` (ESM config: `path.join(import.meta.dirname, ...)`; the file
    exports `get`, `set`, `refreshTags`, `getExpiration`, `updateTags` per the shipped
    `cacheHandlers.md`; entries stored as JSON with the value base64-encoded, one file per
    key, tags in `tags.json`): `next build` itself calls the handler (`get ... miss`, `set
    ... 174 bytes tags=products`, `get ... hit`); at run time nothing is logged for
    prerendered pages until `revalidateTag` (`updateTags products`), then the next request
    gives `get ... miss`, `set`. **Two instances sharing the directory** (ports 3511 and
    3512): A and B return the same stamp; after `revalidateTag` on A both return the new
    stamp. **Default in-memory handler**: A and B return different pids and times; after
    `revalidateTag` on A, A's stamp changes and B's does not. **`remote` handler only**
    (`cacheHandlers: { remote: ... }`, `"use cache"` and `"use cache: remote"` functions in
    one route): the `local` value differs between instances (pid 11764 and 11766), the
    `remote` value is the same (pid 11764 on both). Not run: Redis, `refreshTags` with a
    real shared store, eviction, a handler that pipes the stream, `cacheMaxMemorySize` effect
    on the page cache and image cache (the shipped doc says it sizes both).
17. Several instances (`sa`, `dp`, `st`). Default build IDs differ per build
    (`qiQKt8XbIir6_A0jh5GHK`, `1ts2cKyc10NZ_Iuf900vi`), and so does `encryptionKey` in
    `.next/server/server-reference-manifest.json` (keys `node`, `edge`, `encryptionKey`);
    `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY=<openssl rand -base64 32>` is used verbatim (equal to
    the env value). `generateBuildId: () => process.env.GIT_SHA ?? null` gives `abc1234`
    twice. `deploymentId: process.env.DEPLOYMENT_ID` adds `?dpl=dpl-2026-12-16` to the CSS and
    JS URLs, and a request with `x-deployment-id: old-one` and `RSC: 1` gets `307
    Temporary Redirect`, `location: /catalog?_rsc`, `x-nextjs-deployment-id:
    dpl-2026-12-16` (the shipped "hard navigation on mismatch"). Not run: the
    "Failed to find Server Action" error itself, `supportsImmutableAssets`.
18. A reverse proxy and a stream (nginx 1.30.9, `nginx:stable-alpine`, `--network=host`, a
    scratch route `/api/ticks` that enqueues `tick 1`..`tick 5` 300 ms apart and returns a
    `ReadableStream`). Direct, nginx default, and `proxy_buffering off`: ticks arrive 0.00,
    0.30, 0.60, 0.90, 1.20 s apart. **nginx with `gzip on; gzip_types text/plain` and
    `curl --compressed`: time to first byte 1.507 s** (direct 0.003 s) and all five ticks
    arrive together. Next.js sending `X-Accel-Buffering: no` through `headers()`: time to first
    byte 0.007 s through the same nginx and the ticks 300 ms apart again (an
    `add_header` set in nginx itself does nothing: the header must come from upstream).
    The streamed product page (`/catalog/tea-01`, ~24 KB shell then one small tail 600 ms
    later) showed no difference through nginx (time to first byte 5 to 6 ms in all three):
    the reader's "proxy buffers" must be tested with a small-chunk stream, not a page.
    Next.js sends no `X-Accel-Buffering` of its own.
19. Counts for the budget. The facts are real runs; the lab adds: Dockerfile (28 lines),
    `.dockerignore` (9), `scripts/probe.sh` (about 35), `src/security/headers.ts` (about 30),
    `src/config/env.ts` (about 25), `src/config/serverEnv.ts` (about 8), `instrumentation.ts`
    (about 10), `test/security.test.mts` (about 6 tests). Expected `npm test` 299 plus 6 or 7.

Facts that could not be run and are marked **unverified**: browser handling of HSTS over HTTP
(specification), the Windows junction note of `output.md`, a Kubernetes rollout, the
Server Actions decrypt failure between two builds, `after()` draining on SIGTERM, graceful
shutdown beyond the exit code, `sharp` memory on glibc, `next start` memory versus
standalone memory, SRI interactivity (rerun), Redis handlers and `refreshTags`, rootless or
ARM Docker, `experimental.taint` beyond one string value (objects, `process.env` itself),
Server Components calling a function that reads `process.env` at prerender (only the page
read of fact 7), the shipped `cdn-caching.md` and `ppr-platform-guide.md` claims.

## Sections (15)

| # | Section | File | Anatomy item | Words |
| --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 3.11.01-why-this-matters.md | 1, 2 | 260 |
| 2 | Self-hosting: `next start`, output tracing and `standalone` | 3.11.02-self-hosting-standalone.md | 3 | 500 |
| 3 | A container for it: the multi-stage Dockerfile | 3.11.03-container-build.md | 3 | 480 |
| 4 | Configuration at build time and at run time | 3.11.04-environment-variables.md | 3 | 440 |
| 5 | Secrets: `server-only`, taint and failing early | 3.11.05-secrets.md | 3 | 470 |
| 6 | Security headers: `headers()` and Proxy | 3.11.06-security-headers.md | 3 | 430 |
| 7 | Content Security Policy under Cache Components | 3.11.07-csp.md | 3 | 510 |
| 8 | Where the cache lives: `cacheMaxMemorySize` and `cacheHandlers` | 3.11.08-cache-storage.md | 3 | 450 |
| 9 | More than one instance: build ID, deployment ID, a reverse proxy | 3.11.09-many-instances.md | 3 | 450 |
| 10 | Guided lab A: build, standalone and the image | 3.11.10-lab-image.md | 4 | 450 |
| 11 | Guided lab B: headers, validated environment, server-only | 3.11.11-lab-headers-env.md | 4 | 460 |
| 12 | Clinic: the container that is up and answers nothing | 3.11.12-common-mistakes.md | 5 | 300 |
| 13 | Exercises (6) | 3.11.13-exercises.md | 6 | 190 |
| 14 | Interview (12) and quiz (9) | 3.11.14-interview-quiz.md | 7, 8 | 440 |
| 15 | Summary, cheat sheet, answer key | 3.11.15-summary-answer-key.md | 9, 10 | 680 |

Total 6,510 prose words (headings count). Hard cap 7,000. Section ceilings are +10% of the
target; the sum of the ceilings is 7,161, so writers land on target and the orchestrator
trims before the chapter passes 7,000 (3.8 to 3.10 ended at 6,998, 6,985 and 6,923 after
review). Part plan budget 6,400; 6,510 is +1.7%, inside the 10% rule (decisions.md). Shape
as 3.10: eight core sections (one per mechanism), two labs ("build and ship", then "secure
and validate"), clinic, exercises, interview with quiz (questions only) and one answers
file (as 3.9.14 and 3.9.15, 3.10.14 and 3.10.15).

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2; a
step that does not apply gets one sentence. Examples live in `examples/3.11/`. Fixture:
`examples/3.11/deploy-app/` (a copy of the `web-next` sources at the 3.10 state, without
`test/`, no `node_modules` committed, `node_modules` hard-linked from `acme-orders/web-next`
with `cp -al` as in 3.6 to 3.10; copy `examples/3.10/probe-lib.sh` to `examples/3.11/` and
add `need_docker` (stops with one line if `docker info` fails, and prints the `dockerd`
command of fact "Docker" above), `stop_container`, `free_port`). **Make the copy with
`tar --exclude=./node_modules ... | tar x` and then `cp -al`, and check `ls node_modules |
wc -l` is 24 and `node_modules/node_modules` does not exist** (the plan's scratch bug).
`variants/<name>/` files are swapped in with explicit `cp` lines the book prints, never an
environment switch and never `sed`: `standalone`, `trace-literal`, `trace-dir`,
`trace-dynamic`, `env-probe`, `secret-server-only`, `secret-plain`, `secret-public`,
`taint`, `register`, `headers`, `proxy-header`, `csp-nonce`, `csp-inline`, `csp-self`,
`csp-report-only`, `csp-sri`, `cache-file`, `cache-remote`, `cache-zero`, `ticks`,
`deployment-id`. Drivers beside `csp.mjs` (Playwright, `PLAYWRIGHT_DIR` and `CHROME_PATH`
as 3.6 to 3.10), `trace-reader.mjs` (prints the file count and the traced data files of a
`.nft.json`), `ticks.sh` (curl lines with arrival offsets), `stamp.sh` (two instances).
Docker probes use `DOCKER_HOST` from the environment and a base-image build argument:
`docker build --build-arg BASE_IMAGE=acme-node-ca` where a probe first builds
`acme-node-ca` (the node image plus the egress proxy's CA, because the sandbox's TLS
interception makes `npm ci` fail with `SELF_SIGNED_CERT_IN_CHAIN`; GUIDE.md says this is
a sandbox detail and the book's Dockerfile needs no change; the probe builds it only when
`NODE_EXTRA_CA_CERTS` names a file). Ports: **3501 and up** (3.10 used 3481 and up; this
plan's scratch used 3501 to 3524; nothing is left running; probe assignment: standalone
3501 and 3502, container 3503 and 3504, env 3505, headers 3506 and 3507, CSP 3508 to 3510,
caches 3511 and 3512, trace 3514, lab 3515, nginx 3516 to 3520, deployment ID 3521,
smoke 3522 and 3523). Every probe builds first, bounds every wait at 90 s, starts servers
in their own process group, kills by pid (`kill -- -"$pgid"`, `docker stop` for
containers), never `pkill`, checks the port with `curl` first (this container has no
`ss`), runs twice and is diffed; the varying parts (chunk and build hashes, pids, ISO
times, image IDs and digests, build seconds, container IDs) are listed in the progress log.
A timing or a size is printed as the run printed it with the run count and the machine
line, and the section says numbers will differ for the reader.

1. Why this matters, objectives, prerequisites (260). Scenario: the app is fast (3.10) and
   works under `next start` on one laptop; the first real deploy asks six questions the
   previous chapters never did: what do I copy to the server, how do I put it in a
   container, where do secrets live, which headers must every response carry, what happens
   with a second instance, and why did the "small" image ship `.env.local`. State each as a
   question a later section runs, not as a result. Six objectives (build a standalone
   output and run it; write and read a multi-stage Dockerfile; separate build-time from
   run-time configuration; keep a secret out of the browser; set security headers and a CSP
   that the app survives; say what changes with a second instance). Prerequisites as above.
   Chapter heading, `::: version` box (Node.js 26.14.0, Next.js 16.4.6, React 19.3.1,
   TypeScript 6.0.3, Docker Engine and CLI 29.9.3, BuildKit/buildx 0.39.0,
   `node:26.14.0-bookworm-slim`, nginx 1.30.9, Chrome for Testing 158.0.8127.36, Playwright
   1.63.0, curl 8.5.0), the network sentence (nextjs.org not fetched), and the Docker
   sentence (the daemon of this machine was started by hand; Docker is real here). No
   terms, no example.

2. Self-hosting: `next start`, output tracing and `standalone` (500). Motivation: "it runs"
   is not "it ships": the server is a Node.js process you now operate. Intuition: moving
   house: you can take the whole attic (`node_modules`) or only the boxes you open (the
   traced files). Defines **self-hosting** (running the Next.js production server, `next
   start`, on infrastructure you control; what that server does: renders, serves
   `.next/static` and `public`, optimizes images, runs Proxy; reverse-proxy advice from the
   shipped `self-hosting.md`, Chapter 9.3 forward), **output file tracing** (`@vercel/nft`
   reads `import`, `require`, `fs` use at build time and writes `.nft.json` files; paths
   relative to `.next/`), the **`standalone` output** (`output: "standalone"`: a folder
   with `server.js`, a trimmed `node_modules`, `package.json`; run with `node server.js`;
   `PORT`, `HOSTNAME`), `outputFileTracingIncludes` and `outputFileTracingExcludes` (named,
   one config line each, fact 4). Runs: baseline build and route table (fact 1); the
   `standalone` variant (fact 2: 46 MB, 1,476 files, eleven packages against 378 MB); the
   by-hand copy of `public` and `.next/static` and `node server.js` on 3501 with the
   `curl` list (fact 3); the same without the copies on 3502 (404 for a chunk and an
   image, `/catalog` 200 but dead: say what the visitor sees without claiming a screenshot);
   `trace-reader.mjs` on `next-server.js.nft.json` (1,205 files) and the `--debug` flag that
   adds only a redirect block (fact 4). What-ifs: a literal `readFile` traces one file, a
   templated one the folder, a computed `...parts` path the whole project with the build's
   warning (fact 4; print the warning with its caret and the standalone file list); the
   `outputFileTracingExcludes` result (1,559 files, `app/` and `src/` stay). Common mistake:
   copying `.next/standalone` alone (404 for every static file); "tracing is magic"
   (dynamic path); a doubled `node_modules` in the project (the scratch bug). Trade-off:
   standalone is smaller and self-contained, it ignores `next start` conveniences (it is
   a snapshot of config at build time: `output.md` and `server.js` embed the config).
   Security: the traced whole-project case puts source, tests and the lock file next to
   the server. Testing: `probe.sh` (lab A). `::: version`: `next build --debug` prints no
   trace in 16.4.6; Turbopack's `.nft.json` extensions (`fileHashes`, `symlinks`). Terms:
   self-hosting (with `next start`), output file tracing, `standalone` output.

3. A container for it: the multi-stage Dockerfile (480). Motivation: "works on my machine"
   is a property of a machine; an image carries the machine. Intuition: a shipping
   container with a labelled manifest: you do not ship the factory (build tools) with the
   product. Defines (nothing in the book defines them yet: Chapter 4.11 and 9.x go
   deeper) **image** (a read-only stack of layers plus metadata: user, command, port),
   **container** (a running process started from an image with its own filesystem view),
   **layer** and **layer cache** (each instruction makes one; unchanged instructions and
   inputs are reused), **build stage** and **multi-stage build** (`FROM ... AS name`,
   `COPY --from=name`; only the last stage ships), **build context** and
   **`.dockerignore`**. Smallest example: the one-stage image (fact 5: 1.22 GB, runs
   `npm start`, exit code 1 on `docker stop`) so the problem is seen; realistic: the
   three-stage Dockerfile of fact 5, printed whole (28 lines, each stage commented
   once), then the numbers: 415 MB against 1.22 GB, layers (base 355 MB, standalone
   47.7 MB, static 868 kB, public 176 kB), `docker run` and the `curl` list, `uid=1000
   (node)`, `docker stop` 0.22 s exit 143. What-ifs: change one source line and rebuild
   (`npm ci` `CACHED`, build 7.6 s; the order `COPY package*.json` before `COPY . .` is why);
   `node:26-bookworm-slim` is v26.15.0 today, so the file pins `26.14.0` (fact 5); the
   base image as a build argument. Common mistakes: no `.dockerignore` (context 469.66 MB,
   `.env.local` inside the image: fact 6d, one `docker run ... cat` line); `HOSTNAME`
   unset or `localhost` (clinic). Trade-off: slim Debian image (no `ps`, no `curl`;
   `docker exec ps` fails) versus Alpine (not run: musl and `sharp` are not claimed),
   one image per environment versus one image everywhere (3.11.4). Security: non-root
   `USER node`, `--cap-drop ALL`, `--read-only` with two tmpfs mounts (fact 6b: print the
   three error lines first, then the zero-error run), the `HEALTHCHECK` (fact 6c), image
   contents are not secret. Testing: `docker build` succeeds, `probe.sh` against the
   container (lab A). `::: version`: the Docker facts and the floating-tag drift
   (observed 2026-12-16). Terms: image, container, layer (and layer cache), multi-stage
   build, `.dockerignore` (owned here: "container build for Next.js; multi-stage
   Dockerfile").

4. Configuration at build time and at run time (440). Motivation: one image should move
   from staging to production unchanged; some values are frozen into it. Intuition: a
   printed menu (build time) versus the waiter's spoken specials (run time). Defines
   **build-time** and **run-time** configuration for a Next.js app; **`NEXT_PUBLIC_`
   inlining** (the build replaces `process.env.NEXT_PUBLIC_X` in client code with the
   string; the shipped `environment-variables.md`); the `.env*` load order from the
   shipped doc (`process.env`, `.env.$(NODE_ENV).local`, `.env.local`, `.env.$(NODE_ENV)`,
   `.env`; `.env.local` skipped when `NODE_ENV` is `test`), cross-referencing 1.12.7 (a
   variable is input from outside: the trust boundary) and forward 4.8 and 8.11. Run (fact
   7, the `ev` variant, saved page text): the same standalone folder started with two
   different `GREETING` values gives `build: build-a` twice, `request: run-b` then
   `run-c`, `public: label-a` twice; `grep` finds `label-a` in one chunk. The rule:
   a value read in a prerendered render is frozen; after `await connection()` (3.7.5)
   it is read per request; `NEXT_PUBLIC_` is always frozen. What-ifs: `.env.local` is
   read by `next build` and absent from `.next/standalone`, and the standalone server reads
   one placed beside `server.js` (fact 7; the lesson is "do not ship `.env` files, give
   the container its variables": `docker run -e`, `--env-file`). A build `ARG` versus a
   build secret (fact 6e: `docker history --no-trunc` shows the `ARG` value, the secret
   mount leaves 0 occurrences). Common mistakes: a secret named `NEXT_PUBLIC_...`; a
   `NEXT_PUBLIC_API_URL` that differs per environment baked into one image; reading
   `process.env.X` in a prerendered component and expecting the runtime value. Trade-off:
   build-time config is fast and static; run-time config needs a dynamic hole.
   Testing: the `ev` page text is the test; the lab (3.11.11) validates the schema. `::: version`:
   Next.js 16.4.6 observed. Terms: `NEXT_PUBLIC_` variable, build-time vs run-time
   configuration (one glossary row). Existing term used: `connection()` 3.7.5.

5. Secrets: `server-only`, taint and failing early (470). Motivation: one wrong import
   sends a key to every visitor. Intuition: a vault door (`server-only`) versus a sticker on
   a box (taint). Defines **secret** (Next.js sense: a value that must exist only in the
   server process: read it in server code from `process.env`, never prefix it), the
   **`server-only` import** (a build error when a Client Component graph reaches the
   module; no package to install in 16.4.6, fact 8), the **Data Access Layer** (the shipped
   `data-security.md`: server-only functions that return minimal DTOs; the DTO glossary
   row of 3.7.10 is reused), **taint** (`experimental.taint`,
   `experimental_taintUniqueValue`: React throws if the tainted value is passed to a Client
   Component; marked experimental), **`register`** in `instrumentation.ts` (runs once when a
   server starts; the shipped `instrumentation.md`). Runs: the three outcomes of fact 8
   (`server-only` build failure with the import trace, plain `process.env` builds and the
   browser value is `"unset"`, `NEXT_PUBLIC_` inlined into one chunk); the "Pages Router"
   wording quoted and flagged as misleading; taint (fact 9: HTTP 200 for the shell, the
   value absent from the HTML, the log line); `register` with `readEnv` (fact 10: the
   message names variables not values, **the process stays alive and health returns 500**).
   What-ifs: tainting one string does not cover a copy or a derived value (the shipped
   caveats: cite, not run beyond one value); `process.env` passed whole. Common mistake:
   "the build passed, so it is safe" (the build fails only with the import). Trade-off:
   `server-only` is a build-time guard on a module; taint is a runtime guard on a value
   and experimental; the DAL is a design. A secret in an image layer is the next section's
   (3.11.4) `ARG` finding; Chapter 8.11 owns management, rotation and vaults. Security
   section is the whole section; testing: `readEnv` unit tests (lab B). `::: version`:
   taint is experimental (shipped), `server-only` needs no dependency (observed). Terms:
   secret, `server-only` (owned: "secrets (Next.js, server-only)"), Data Access Layer,
   taint, `register` (instrumentation), fail fast (one row each; `trust boundary` 1.12.7
   and `safeParse` 1.12.8 cross-referenced).

6. Security headers: `headers()` and Proxy (430). Motivation: browsers take safety
   decisions from response headers; the server must send them on every response. Intuition:
   a stamp on every parcel, including the parcel that was only a refusal. Defines **security
   header** (a response header that tells the browser to restrict itself), the four of the
   lab (`Strict-Transport-Security` with `max-age` and `includeSubDomains`, `X-Content-Type-
   Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and CSP in 3.11.7),
   the **`headers()` config function** (a list of `{ source, headers }`; later match wins
   for the same key, shipped doc) and the Proxy way (3.8.2, `response.headers.set`).
   Runs (fact 11, `curl -sI` list): `headers()` reaches a page, an API route, a `public`
   file, a static chunk, the image URL, a 404 and the proxy's own `400` and `302`; the
   Proxy header reaches the first and misses the chunk, the image URL and the proxy's own
   early returns (and says why: the matcher of 3.8.3, the `return` before the line);
   `poweredByHeader: false` (and `X-Powered-By: Next.js` printed by the default build).
   What-ifs: a `source` with `has` (named, not run). Common mistakes: setting headers
   only in Proxy (fact 11), `includeSubDomains` before every subdomain serves HTTPS, an HSTS
   `max-age` of two years on a staging host (state the consequence in words; HSTS `preload`
   named, not run); HSTS over plain HTTP (unverified, specification: Chapter 8.3). Trade-off:
   `headers()` is static text decided at build, Proxy can compute per request (the nonce
   case, next section) but runs for what its matcher admits. Testing: a pure function
   `securityHeaders(isDev)` with a unit test; `probe.sh` checks the headers on a page and
   a chunk (lab B). `::: version`: Next.js 16.4.6 observed. Terms: security headers via
   `headers()` and Proxy (owned), HSTS, `nosniff`, `Referrer-Policy` (in the one row),
   `poweredByHeader`.

7. Content Security Policy under Cache Components (510). Motivation: headers (3.11.6) say
   how to behave; CSP says what the page may load and run, the browser-side limit on XSS
   (Chapter 8.3). Intuition: a guest list at the door: names (origins), a one-time wristband
   (nonce), or "anyone already inside" (`'unsafe-inline'`). Defines **Content Security
   Policy** (a header with directives such as `default-src`, `script-src`, `img-src`,
   `frame-ancestors`, `object-src`; a source list), **nonce** (a per-response random token
   an inline or external script must carry), **`'unsafe-inline'`**, **`'strict-dynamic'`**,
   **report-only mode** (`Content-Security-Policy-Report-Only`: log, do not block).
   Runs (facts 12 and 13, `csp.mjs` output saved): the shipped Proxy nonce recipe, routes
   stay `◐`, 26 scripts with 14 nonces, 12 console violations, page not interactive;
   `script-src 'self' 'unsafe-inline'` through `headers()`: 0 messages and interactive;
   `'self'` alone: 14 inline-script violations, dead page; report-only: the same 14 as
   `info`, page works; `experimental.sri`: `integrity` attributes appear and the inline
   violations stay (rerun to print interactivity). Say what each shows and what it does not
   (the shipped doc: nonces need dynamic rendering, so no static shell: the cost is the
   whole point of 3.4 to 3.5; no claim about numbers for that cost, none was measured).
   What-ifs: the policy of fact 13 as the lab's; `'unsafe-eval'` only in development
   (shipped note: React uses `eval` in development). Common mistakes: shipping a strict policy
   without report-only first; a nonce policy on a Cache Components app (this section's run);
   treating `'unsafe-inline'` as no protection: it still blocks other origins, `object-src`,
   framing and form targets, but not injected inline script (be exact; XSS depth is 8.3).
   Trade-off table (three rows, 40 words): nonce via Proxy, `unsafe-inline` via `headers()`,
   hash or SRI experiments. Testing: `csp.mjs` on four pages (lab B). `::: version`:
   nonce incompatibility with PPR per the shipped doc, SRI experimental. Terms: Content
   Security Policy, nonce, `'unsafe-inline'`, report-only mode (glossary rows; `'strict-
   dynamic'` inside the CSP row).

8. Where the cache lives: `cacheMaxMemorySize` and `cacheHandlers` (450). Motivation:
   `"use cache"` (3.5) stores in this process's memory; a second process has its own.
   Intuition: one fridge per kitchen versus a shared pantry. Defines **`cacheMaxMemorySize`**
   (bytes of in-memory cache per instance; default 50 MB per the shipped doc; `0` disables),
   **`cacheHandlers`** (config object: `default` for `"use cache"`, `remote` for `"use cache:
   remote"` (3.5.3), extra named handlers; `"use cache: private"` is not configurable),
   the **handler interface** (`get`, `set`, `refreshTags`, `getExpiration`, `updateTags`;
   entries `value` stream, `tags`, `stale`, `timestamp`, `expire`, `revalidate`; the
   stream is read once; the shipped `cacheHandlers.md`) and **soft tags** (named in one
   sentence). Runs (fact 16; `stamp.sh` output saved): `cacheMaxMemorySize: 0` gives three
   different times, `1024` and the default one time; the file handler's log through a build
   (miss, set 174 bytes, hit) and through a `revalidateTag` (`updateTags`, miss, set); two
   instances on a shared directory (same stamp, same after revalidation); two instances on
   the default handler (different pids, B stale after A revalidated); `remote` only (`local`
   differs, `remote` same). Print the handler (about 45 lines, in `examples/3.11/`, not in
   the lab) once, with the three rules of the shipped doc it obeys (consume the stream
   once, return `undefined` on a miss, wrap bytes in a new stream). What-ifs: `"use cache:
   remote"` function plus no `remote` handler configured (default in-memory used: not run
   here; the 3.5.3 sentence says it); a store without eviction (the shipped doc requires a
   TTL or size bound; the example has none: say so). Common mistakes: a handler that keeps
   the received stream; `JSON.stringify` of a `Buffer` or `Map` (shipped
   `self-hosting.md`: the `segmentData.get is not a function` error, cited, not run);
   expecting a shared cache without configuration. Trade-off: handlers cost a network hop
   and a serialization; one instance with a persistent disk needs none (shipped
   `self-hosting.md`). Security: cached values are data at rest (a tenant key belongs in
   the cache key: cross-reference 3.5 and 3.8.10; no new claim). Testing: the two-instance
   probe is the test. `::: version`: `cacheHandlers` stable in 16.0.0 (shipped version
   history); the older `cacheHandler` (singular, ISR and page cache) is named once from
   `self-hosting.md` and not run. Terms: `cacheMaxMemorySize`, `cacheHandlers` (owned;
   moved from 3.5 on 2026-12-10), cache handler (one row), soft tag (inside it).

9. More than one instance: build ID, deployment ID, a reverse proxy (450). Motivation: a
   second instance, or a rolling deploy, exposes three things a single process hides.
   Intuition: two cashiers who must give the same prices and honour each other's receipts.
   Defines **build ID** (`.next/BUILD_ID`, random per build unless `generateBuildId`),
   **deployment ID** and **version skew** (a browser holding code from one deploy talking to
   a server of another; `deploymentId` adds `?dpl=` to assets and makes a mismatching
   navigation a full reload), **Server Actions encryption key**
   (`NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`, one per build by default), **reverse proxy**
   (a server in front of the app that forwards requests; load balancing and CDNs are
   Chapter 9.3). Runs: fact 17 (two builds give two build IDs and two keys; the env key is
   used verbatim; `generateBuildId` gives `abc1234` twice; `?dpl=` in the HTML; `x-deployment-id:
   old-one` gets `307` to `/catalog?_rsc`); fact 18 (the ticks table: direct, nginx default,
   `proxy_buffering off`, `gzip on` with the 1.507 s time to first byte, then
   `X-Accel-Buffering: no` from Next.js and 0.007 s; the 24 KB page that showed nothing).
   What-ifs: an `add_header` in nginx does nothing for buffering (fact 18). Common mistake:
   "I tested streaming through nginx with a page"; building once per instance (different
   keys; the shipped doc's "Failed to find Server Action", cited, unverified here); a
   `deploymentId` that changes without a deploy. Trade-off: one image everywhere gives
   one build ID; the deployment ID costs a full reload at a mismatch. Security: do not
   print or log the encryption key; the key is a secret (3.11.5). Testing: `probe-nginx.sh`.
   `::: version`: `deploymentId` and the nginx header advice are from the shipped
   `self-hosting.md` (observed 16.4.6, nginx 1.30.9). Terms: build ID, `deploymentId`,
   version skew, reverse proxy (one row each; the proxy row forwards to 9.3).

10. Guided lab A: build, standalone and the image (450). Real `acme-orders/web-next`
    changes: `next.config.ts` gets `output: "standalone"` and `poweredByHeader: false`;
    creates `Dockerfile` (fact 5, 28 lines), `.dockerignore` (9 lines), `scripts/probe.sh`
    (the ten checks of fact 15; at this point the last four fail by design and the section
    shows `FAIL` then explains it is Lab B's). Steps with real output: `npm run
    build:web-next` (route table unchanged); `ls` the standalone and its size; copy the
    three folders to a temp dir and `node server.js` on 3501 with `probe.sh` (6 ok, 4 FAIL
    for the headers); `docker build` (`--build-arg BASE_IMAGE` note) and `docker run`
    with `probe.sh` against 3503; `docker stop` timing and exit code; the `--read-only`
    run (print the error lines, then the two tmpfs mounts). Gates: `npm test` 299, `npm
    run typecheck` clean, `npm run build:web-next` passes. Tests: none added (shell and
    Docker); the probe is the test. Not run in this section: `next dev`, ARM, Compose.
    Files in `examples/3.11/lab/`: `probe-lab-a.sh`, `lab-a-gates.sh`, saved outputs.

11. Guided lab B: headers, validated environment, `server-only` (460). Real `web-next`
    changes: creates `src/security/headers.ts` (`contentSecurityPolicy(isDev)`,
    `securityHeaders(isDev)`), `src/config/env.ts` (`readEnv(source)`: Zod schema, `APP_ENV`
    `development|production` default `development`, `SESSION_SECRET` min 32 and
    `PAYMENT_KEY` starting `sk_` required only when `APP_ENV` is `production`; throws one
    `Error` naming the variables, never the values), `src/config/serverEnv.ts` (`import
    "server-only"`, memoized `serverEnv()`; no route reads it yet: Chapter 8.11 does, the
    section says so), `instrumentation.ts` (`register`: `readEnv(process.env)` when
    `NEXT_RUNTIME` is `nodejs`); changes `next.config.ts` (`headers()` through
    `securityHeaders`, import with `.ts`), `tsconfig.json` (`allowImportingTsExtensions`,
    fact 14: print the TS5097 first), `scripts/probe.sh` unchanged (its last four checks
    now pass). Tests in `test/security.test.mts` (about 7: the header list has the four keys;
    the CSP has `frame-ancestors 'none'` and `object-src 'none'`; `'unsafe-eval'` only when
    `isDev`; `readEnv` accepts development defaults; rejects a short `SESSION_SECRET` in
    production and names it; does not echo the value; accepts a valid production set).
    Steps: unit tests, build, `probe.sh` all ten `ok` (fact 15), `csp.mjs` on four pages
    (fact 13: 0 messages), `APP_ENV=production` with no secrets: the `register` failure and
    the `500` health (fact 10), then with secrets 200, then in the container with `docker
    run -e APP_ENV=production -e SESSION_SECRET=... -e PAYMENT_KEY=...`. `proxy.ts` is not
    changed (deviation 1). Gates after both labs: `npm test` 299 plus the new tests (about
    306; the 3.11.11 writer records the exact total), `npm run typecheck` clean, `npm run
    build:web-next` passes, `node scripts/check-book.mjs` ok. Files in `examples/3.11/lab/`:
    `probe-lab-b.sh`, `lab-b-gates.sh`, saved outputs.

12. Clinic: the container that is up and answers nothing (300). Four cases, real output
    each, fixes as diffs: (1) `HOSTNAME=localhost` (host 000, inside 200: fact 6a); (2)
    `--read-only` without tmpfs (200 and three error lines: fact 6b); (3) a computed
    `readFile` path (the whole-project warning and the file list: fact 4) fixed by a literal
    path; (4) a strict nonce CSP on the Cache Components app (fact 12) fixed by the policy
    of 3.11.7. A fifth line without a run: the `.env.local` in the image (3.11.3's one
    `cat`). Debugging order printed as a numbered list of four commands (`docker logs`,
    `docker exec ... node -e fetch`, `docker inspect --format '{{.State.Health.Status}}'`,
    `curl -sI`). Files `examples/3.11/clinic/`.

13. Exercises (190). Six, starters in `examples/3.11/exercises/`, each with a check and a
    solution in `examples/3.11/solutions/`, verified by saved output: `ex-env` (move a
    value so it is read per request: starter prints the frozen value), `ex-trace` (change
    a computed path so the standalone has one data file), `ex-ignore` (write a
    `.dockerignore` that cuts the context under 10 kB and keeps `.env.local` out),
    `ex-headers` (add `Permissions-Policy` through `headers()` and test it), `ex-secret`
    (make the leak a build failure with one line), `ex-cache` (a handler that returns
    `undefined` on every `get`: predict the stamps, then run).

14. Interview (12) and quiz (9) (440): questions only, each answerable from a saved
    output under `examples/3.11/`; intended answers recorded in `course/decisions.md`
    ("3.11.14 intended answers", as 3.10 did) for the 3.11.15 writer. Interview topics:
    standalone versus `next start`; what tracing cannot see; why a multi-stage build; build
    versus run-time variables and `NEXT_PUBLIC_`; `ARG` versus secret mount; `server-only`
    versus taint; why the process stays alive after a failed `register`; `headers()`
    versus Proxy and what each reaches; why a nonce CSP breaks the static shell; what
    `cacheHandlers` changes for two instances; deployment ID and version skew; a proxy
    that buffers a stream. Quiz: nine short ones on printed numbers (46 MB, 14 and 12
    scripts, `307`, 1.507 s).

15. Summary, cheat sheet, answer key (680). Summary of the chapter (one paragraph per
    core section), a cheat sheet as a text block (commands and the one-line rules), the
    caveats collected from the version boxes and this plan's unverified list, further
    reading as shipped doc paths under `node_modules/next/dist/docs/01-app/` plus public
    URLs stated as not fetched, and the answer key to 3.11.13 to 3.11.14. Chapter closes Part
    03: one sentence names Part 04 (Chapter 4.11 goes deeper on containers and shutdown).

## Terms

Owns (matches course/plans/part-03.md section 3): self-hosting (`next start`, output
tracing, `standalone` output) 3.11.2; container build for Next.js, multi-stage Dockerfile
3.11.3; security headers via Proxy and `headers()` 3.11.6; secrets (Next.js, `server-only`)
3.11.5; `cacheHandlers` and `cacheMaxMemorySize` 3.11.8 (moved from 3.5 on 2026-12-10; 3.5.3
names them and says Chapter 3.11).

Term amendments to the Part plan table (taught here and nowhere else in Part 03; record in
decisions.md): image, container, layer, multi-stage build, `.dockerignore` (3.11.3);
`NEXT_PUBLIC_` variable, build-time vs run-time configuration (3.11.4); Data Access Layer,
taint, `register` (instrumentation), fail fast (3.11.5); HSTS, `poweredByHeader` (3.11.6);
Content Security Policy, nonce, `'unsafe-inline'`, report-only mode (3.11.7); cache handler,
soft tag (3.11.8); build ID, `deploymentId`, version skew, reverse proxy (3.11.9). Before
writing, each section writer re-checks `course/glossary.md` (checked 2026-12-16: no row
for Docker, image, container, secret, CSP, nonce, `server-only`, build ID, HSTS,
reverse proxy; rows exist for `trust boundary` 1.12.7, `safeParse` 1.12.8, `connection()`
3.7.5, health route 3.7.10, request-time API 3.2.5, `"use cache: remote"` 3.5.3, Proxy
3.8.2, matcher 3.8.3, draft mode 3.7.7, DTO and shared singleton 3.7.10, static shell 3.4.7).
The Part plan says "1.10 env vars": Chapter 1.10 is TypeScript foundations; no chapter
defines environment variables as a term, so 3.11.4 defines them in one sentence and
cross-references 1.12.7 (a variable is untrusted input) and forward 4.8; record in
decisions.md.

Cross-references (defined elsewhere, not redefined): static shell and dynamic hole
3.4.7; blocking prerender and `<Suspense>` 3.4.5, 3.5.7; `"use cache"`, `cacheTag`,
`cacheLife`, `revalidateTag`, `updateTag` 3.5 and 3.6.11; `"use cache: remote"` 3.5.3;
Proxy, matcher, early returns 3.8.2, 3.8.3, 3.8.5; `connection()` and the health route
3.7.5, 3.7.10; request-time APIs 3.2.5; Client and Server Component boundary 3.2.3 to 3.2.6;
image optimizer `localPatterns` 3.9.7; chunks 3.10.5; trust boundary and Zod `safeParse`
1.12.7, 1.12.8. Forward references only (one plain sentence, no teaching): graceful
shutdown, health checks and containers 4.11; configuration 4.8; CSP and XSS 8.3; secrets
8.11; supply chain 8.12; reverse proxies, load balancers, CDNs 9.3; observability 9.7;
budgets in CI 9.9. Use "Chapter 9.3" (not "Section") for Parts 04 and later.

Glossary rows to add (one per owned term, sorted, in the section that defines it):
`self-hosting`, `output file tracing`, `standalone output` (3.11.2); `image (container)`,
`container`, `layer (container image)`, `multi-stage build`, `.dockerignore` (3.11.3);
`NEXT_PUBLIC_ variable`, `build-time vs run-time configuration` (3.11.4); `secret`,
`server-only`, `Data Access Layer`, `taint`, `register (instrumentation)`, `fail fast`
(3.11.5); `security header`, `HSTS`, `headers() (next.config)`, `poweredByHeader` (3.11.6);
`Content Security Policy`, `nonce`, `unsafe-inline`, `report-only mode` (3.11.7);
`cacheMaxMemorySize`, `cacheHandlers`, `cache handler`, `soft tag` (3.11.8); `build ID`,
`deploymentId`, `version skew`, `reverse proxy` (3.11.9). Existing rows touched: `"use cache:
remote"` (3.5.3) gets no edit (it already points at Chapter 3.11); the 3.11.8 writer does not
edit closed chapters.

## Lab

Part plan row 3.11 is followed, with the recorded deviations below. `web-next` after 3.11
(no new dependency; `acme-orders/package.json` and `web-next/package.json` unchanged):

Lab A (3.11.10): creates `Dockerfile`, `.dockerignore`, `scripts/probe.sh`; changes
`next.config.ts` (`output: "standalone"`, `poweredByHeader: false`).

Lab B (3.11.11): creates `src/security/headers.ts`, `src/config/env.ts`,
`src/config/serverEnv.ts`, `instrumentation.ts`, `test/security.test.mts`; changes
`next.config.ts` (`headers()`), `tsconfig.json` (`allowImportingTsExtensions`).

Must already exist (all true after 3.10): `app/api/health/route.ts` (`connection()`),
`proxy.ts`, `public/products/*.jpg`, `cacheComponents` and `partialPrefetching` true,
`package-lock.json` in `web-next` (needed by `npm ci`), `src/shop/getCatalog.ts`.

Docker in the lab: **Docker exists in this container but its daemon does not run**; every
Docker step was run against a `dockerd` started by hand (fact "Docker" above). The
Dockerfile is therefore built and run for real, and the book says: if you have no Docker,
the by-hand steps of 3.11.2 produce the same folder the `runner` stage copies and
`probe.sh` runs against it. No Docker Compose, no registry push.

Examples: `examples/3.11/deploy-app/` (fixture and variants, 3.11.2 to 3.11.9),
`examples/3.11/lab/`, `examples/3.11/clinic/`, `examples/3.11/exercises/`,
`examples/3.11/solutions/`, `examples/3.11/quiz/` if a quiz item needs a run, with their
saved `*-output.txt` files. The lab's `Dockerfile` and `.dockerignore` live only in
`acme-orders/web-next/`; the fixture holds copies that the probe diffs against the lab.

### Deviations from the Part plan row 3.11 (record in decisions.md)

1. "security headers via `proxy.ts` (`Strict-Transport-Security`, `Content-Security-
   Policy`, `Referrer-Policy`)": the lab sets them in `next.config.ts` through `headers()`
   and does **not** change `proxy.ts`. Reason (facts 11, 12): `headers()` reaches static
   chunks, the image optimizer and the proxy's own `400` and `302`; a Proxy header misses
   all of them. Proxy remains the taught alternative and is run in 3.11.6.
2. CSP has no per-request nonce. Reason (fact 12): the shipped recipe in Proxy leaves the
   static-shell scripts without a nonce (14 of 26), the browser blocks the rest and the
   page is not interactive; the shipped doc says PPR is incompatible. The policy is
   `script-src 'self' 'unsafe-inline'` with the limits stated in 3.11.7.
3. "a tiny Dockerfile for `node:26-bookworm-slim`": the base is `node:26.14.0-bookworm-
   slim` through `ARG NODE_VERSION`, because `node:26-bookworm-slim` is v26.15.0 on
   2026-12-16 and versions.md pins 26.14.0; the file is a three-stage build, not "tiny" in
   lines (28) but the image is 415 MB against 1.22 GB single-stage.
4. "output trace (`next build --experimental-next-config-strip-types --debug`)": `--debug`
   prints no trace in 16.4.6 (fact 4); the section reads `.next/*.nft.json` with a small
   `node` reader and shows the Turbopack warning for a computed path. `npm run
   build:web-next` already passes the strip-types flag.
5. "smoke test (`curl` against `next start --port 3001`)": ports start at 3501 (the
   chapter convention: 3.10 used 3481 and up); the file is `scripts/
   probe.sh` as the Part plan names it, run against `next start`, the standalone folder
   and the container.
6. "secrets in `.env.local` (probed `next build` failure when the secret leaks into a
   Client Component bundle)": the build fails only when the module has `import
   "server-only"`; a plain `process.env.X` in a Client Component builds and reads empty;
   `NEXT_PUBLIC_X` is inlined (fact 8). 3.11.5 shows all three. `.env.local` itself is shown
   in 3.11.4 (read at build, not copied to standalone).
7. Added files beyond the Part plan's creates column: `src/security/headers.ts`,
   `src/config/env.ts`, `src/config/serverEnv.ts`, `instrumentation.ts`,
   `test/security.test.mts`, and the `tsconfig.json` option. `serverEnv()` is read by no
   route yet.
8. The Part plan lists "1.10 env vars" as a prerequisite: there is no such chapter (1.10 is
   TypeScript foundations); see Terms.
9. Chapter budget 6,510 against 6,400 (+1.7%), two lab sections as in 3.9 and 3.10.

## Decisions taken in this plan (also in course/decisions.md)

- Docker is used for real, through a daemon started by hand in the container; the probes
  stop with one line and the `dockerd` command when `docker info` fails.
- Headers through `headers()`; Proxy shown as the alternative and its misses run (deviation
  1). No nonce CSP in the lab; the failing nonce run is a section, not a feature
  (deviation 2).
- Base image pinned `node:26.14.0-bookworm-slim` through `ARG` (deviation 3).
- Env validation only strict when `APP_ENV=production`, so `npm run build:web-next`,
  `next start` of earlier chapters and every earlier probe keep working with no variables.
- The nginx experiment uses `nginx:stable-alpine` (1.30.9) with `--network=host`; the
  claim is only what the five-tick route and the gzip setting showed.
- Taint is run once and flagged experimental; nothing else in the chapter depends on it.
- Ports for 3.11 probes start at 3501. Scratch runs left no server, container or `nginx`
  running; the `dockerd` started by the plan is stopped by pid at the end.

## Versions

Rows of course/versions.md the `::: version` box uses: Node.js 26.14.0; Next.js 16.4.6;
React / react-dom 19.3.1; TypeScript 6.0.3; Zod 4.6.7; Chrome for Testing 158.0.8127.36 and
Playwright 1.63.0 (rows added in 3.6); curl 8.5.0 (3.7). Not in versions.md yet; the 3.11.1
writer adds them with the command that printed each value (3.6 review lesson):
Docker Engine and CLI 29.9.3 (`docker version --format '{{.Server.Version}}'`, API 1.56,
build 5457199), Docker Buildx 0.39.0 (`docker buildx version`), `node:26.14.0-bookworm-slim`
(digest `sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c`, Node
v26.14.0, npm 11.21.3, Debian 12.15; `docker image inspect --format '{{index
.RepoDigests 0}}'`; the floating `node:26-bookworm-slim` was v26.15.0 on 2026-12-16),
nginx 1.30.9 (`nginx:stable-alpine`, digest `sha256:83cc137be6094da4a311e2882a048eb15d463ff06
250f4c05dd611d27468bdce`, `nginx -v`; used only for 3.11.9).

Version-sensitive facts to flag with `::: version`: `next build --debug` prints no trace
(observed); `output: "standalone"` contents and the Turbopack whole-project warning
(observed); `server-only` needs no package and its Pages Router wording (observed);
`experimental.taint` (shipped: experimental); `register` failure leaves the process alive
(observed); `headers()` reach and the Proxy matcher (observed); CSP nonce incompatibility
with PPR (shipped doc, observed); `experimental.sri` (shipped: experimental, observed
only to leave inline violations); `cacheHandlers` (stable since 16.0.0, shipped) and
`cacheMaxMemorySize` default 50 MB (shipped); `deploymentId`, `x-deployment-id` and the
`307` (observed); `X-Accel-Buffering` advice (shipped, observed with nginx 1.30.9 and
`gzip on`); the floating Node image tag drift (observed 2026-12-16); Docker and BuildKit
behaviour (`ARG` in history, secret mounts: observed with 29.9.3).

## Docs

Installed with Next.js 16.4.6, read from
`acme-orders/web-next/node_modules/next/dist/docs/01-app/`:

- `02-guides/self-hosting.md` (reverse proxy, image optimization, Proxy, environment
  variables, caching and ISR, build cache, multi-server deployments, version skew,
  streaming and nginx, multi-instance cache coordination, `after()`),
  `01-getting-started/17-deploying.md` (Node server, Docker, static export, adapters),
  `03-api-reference/05-config/01-next-config-js/output.md` (output tracing, `standalone`,
  `outputFileTracingIncludes` and `Excludes`, `outputFileTracingRoot`)
- `02-guides/environment-variables.md`, `02-guides/data-security.md` (DAL, DTO,
  `server-only`, taint, `NEXT_PUBLIC_`), `05-config/01-next-config-js/taint.md`,
  `02-guides/production-checklist.md` (the Security list)
- `05-config/01-next-config-js/headers.md`, `poweredByHeader.md`, `02-guides/
  content-security-policy.md` (nonces, "Without Nonces", SRI, PPR incompatibility),
  `03-file-conventions/proxy.md` (matcher)
- `05-config/01-next-config-js/cacheHandlers.md`, `cacheMaxMemorySize.md`,
  `incrementalCacheHandlerPath.md` (the older `cacheHandler`, named), `generateBuildId.md`,
  `deploymentId.md`, `supportsImmutableAssets.md`, `02-guides/how-revalidation-works.md`
- `03-file-conventions/instrumentation.md` and `02-guides/instrumentation.md`
  (`register`, `onRequestError`: named for Chapter 9.7)

Outside the installed docs: Docker and BuildKit behaviour from the runs above; the nginx
documentation for `proxy_buffering`, `gzip` and `X-Accel-Buffering` is named, not fetched.
Public URLs for Further reading are taken from the links the installed docs contain (for
example `app/guides/self-hosting`, `app/guides/content-security-policy`,
`app/api-reference/config/next-config-js/output`, the `with-docker` example) plus
`https://docs.docker.com/` pages for multi-stage builds, `.dockerignore` and build secrets,
and `https://developer.mozilla.org/docs/Web/HTTP/CSP`, all stated as not fetched, as in
3.6.15 to 3.10.15.

## Notes for section writers

Lessons from reviews/chapter-3.6.md to 3.10.md (all apply), plus the rules of this
chapter:

- **Re-run before you print.** Plan facts differed from runs several times in earlier
  chapters (3.10: a median, an LCP, a count). Every number, line and ordering in the plan
  is a starting point: run the probe into a saved file and print what the run printed. If
  a fact here does not reproduce, say what the run showed and record it in the progress
  log.
- **No unmeasured claims.** No sentence about attackers, search ranking, hosting cost,
  throughput, cold starts or "faster in production" unless a saved run gives it. The cost
  of giving up the static shell for a nonce CSP is not measured here: say the doc names it
  and that no number was taken. No Lighthouse-style scores.
- Pasted blocks equal saved output line for line (the `$ bash examples/3.11/probe-x.sh`
  line is the convention of 3.8 to 3.10); a check script maps every `text` block to a saved
  file as the 3.10 review did. Docker output is long: print the lines that carry the
  point, keep the saved file whole, and say "excerpt" with the line count.
- Every probe builds first and bounds every wait; copy `examples/3.10/probe-lib.sh` into
  `examples/3.11/`. Run probes as `bash script.sh`. Start servers in their own process
  group, kill by that pid, `docker stop` containers by name, remove them (`docker rm`) and
  never `pkill`. Check the port with `curl` first. Leave no container, image build or
  `nginx` running; the daemon the writer starts is stopped by pid.
- Qualify claims: `next build` then `next start` or `node server.js`, Node.js 26.14.0,
  Next.js 16.4.6, Docker 29.9.3, one machine, one date. Where a run contradicts the shipped
  docs, report the observation and say the docs differ (the nonce case agrees; the
  `X-Accel-Buffering` doc is about proxy buffering and held only with `gzip on`).
- Never print a real secret: use obvious fixtures (`sk_live_abc`, `tok_abcdef`,
  `s3cret-from-dotenv`) and say they are fixtures. The lab never writes a secret file into
  the repo; `.env*` is already git-ignored in `web-next/.gitignore`; probes pass variables
  through the environment.
- Unsafe-looking items are fixtures: the nonce Proxy, the `server-only` leak, the computed
  `readFile`, the `revalidate` probe route and the `ticks` route live in
  `examples/3.11/deploy-app/variants/` only, never in `web-next`.
- Hash-named files (chunks, `BUILD_ID`, image IDs and digests, container IDs), pids, ISO
  times, seconds and sizes vary: run twice, list what varies in the progress log. The
  stamps in the cache probe print pids and times on purpose; compare equality, not values.
- The Proxy runs for every route measured here except where its matcher excludes
  (`_next/static`, `_next/image`, `favicon.ico`); the headers probe shows exactly that.
- Honest Docker sentence in 3.11.1 and 3.11.10: Docker's daemon was started by hand in this
  container; readers use their own; the egress-proxy CA base image is a sandbox detail and
  stays in `examples/3.11/` and GUIDE.md. GUIDE.md gets one short paragraph for the probes
  (Docker needed for three of them; they stop with one line if the daemon is missing).
- Word counts include headings; ceilings are +10% of the section target and the chapter hard
  cap is 7,000. Wrap prose at 88 columns. Code lines at most 90 characters (the Dockerfile
  and shell included). Tables only for comparisons (the CSP trade-off, the header reach
  table, the image sizes); at most 25% bullets and tables per teaching section; the 3.11.15
  cheat sheet is a code block or a short table, not a list of bullets.
- `check-refs`: 3.11 forward references to Chapters 4.8, 4.11, 8.3, 8.11, 8.12, 9.3, 9.7 and
  9.9 are expected (use "Chapter", not "Section").
