# Chapter 3.9 — Metadata, SEO, Internationalization, Images & Fonts

Status: approved (automatic, 2026-12-12)

Part: 03. Prerequisites: 3.8 (the root `proxy.ts` runs for every page, `robots.txt`,
`sitemap.xml` and image route the chapter adds; `getTenant()`), 3.5 (Cache Components,
blocking prerender, `"use cache"`), 3.4 (static shell, `<Suspense>`, request
memoization), 3.3 (streaming, `notFound()`, the 200 plus `noindex` answer of 3.3.6),
3.2 (request-time APIs, `cookies()`, `headers()`), 3.1.4 (async `params`, the one-line
mention of `generateMetadata`), 3.1.6 (the `metadata` export the scaffold ships), 3.7.5
(`connection()` and `GET` handlers). Outside Part 03: 1.4.5 and 1.4.7 (`Intl`
formatters), 2.5 (locale as app-wide state).

## Scope

The metadata API (the `metadata` object, `generateMetadata`, `title.template`,
`metadataBase`, `alternates.canonical`, `openGraph`, merge order), how Next.js 16 puts the
tags into the HTML (streaming metadata, the HTML-limited-bot list, the Cache Components
rules and their build error), the file conventions `opengraph-image.tsx` (with
`ImageResponse` from `next/og`), `robots.ts` and `sitemap.ts`, JSON-LD as a plain
`<script>`, the `next/image` component and the `/_next/image` optimizer (URL shape,
response headers, `sizes`, `fill`, `preload`, `deviceSizes`, `qualities`, `formats`,
`localPatterns`, `remotePatterns`, `dangerouslyAllowLocalIP`), `next/font` (Google and
local, `display: "swap"`, subsets, the generated fallback face, the preload `Link`
header), and a small i18n pass: locales, messages, the `[lang]` root-parameter pattern
from the shipped guide, `Accept-Language`, and `next-intl` named only. Core Web Vitals
(LCP, CLS) and how to measure them are Chapter 3.10 (forward references in one sentence
each); `headers()`-based security headers and the Docker build are Chapter 3.11; XSS is
Chapter 8.3, SSRF is Chapter 8.5; CDNs are Chapter 9.3; real-world search-engine ranking
behaviour is not claimed anywhere (the book teaches what the HTML contains, not what a
search engine does with it). `next dev` behaviour, `generateImageMetadata`,
`generateSitemaps`, `manifest`, app icons, `generateViewport` and the `twitter` field
are out of scope (named in one sentence at most, pointing to the shipped docs).

## Verified facts already in hand

Every item below was run on 2026-12-12 against a scratch copy of `acme-orders/web-next`
at the state after 3.8 (Next.js 16.4.6, Node.js 26.14.0, `cacheComponents` and
`partialPrefetching` true, `proxy.ts` present, `next build` then `next start`, curl 8.5.0
and ImageMagick `identify` for image sizes). Scratch additions, all outside the repo:
`public/products/tea-01.jpg` (a 1600 x 1000 gradient made with `convert`),
`generateMetadata` and an `opengraph-image.tsx` under `app/(shop)/catalog/[sku]/`,
`app/robots.ts`, `app/sitemap.ts`, `src/ui/ProductImage.tsx`, a probe page with three
`<Image>` variants, and three small fixture apps (`fx`: one page, no dynamic layout;
`i18`: a `[lang]` root segment). The section writers re-run each item into a saved
file and replace any number that differs (byte counts depend on the source image;
hash-named routes depend on the path). None of this is book text yet. nextjs.org was
unreachable (the proxy answered 403): docs facts come from
`acme-orders/web-next/node_modules/next/dist/docs/01-app/`. Network facts are fact 16.

1. Baseline. Before 3.9 every page, `/catalog/tea-01` included, has `<title>Acme
   Orders</title>` and `<meta name="description" content="Order from Acme"/>` (the
   root-layout `metadata` from 3.1.6; no page exports its own). `cd acme-orders && npm
   test` is `tests 281, pass 281` (the 3.8.11 total). `next build` prints the 3.8 table:
   `/catalog/[sku]` is `◐`, there is no `generateStaticParams`, the last line is
   `ƒ Proxy (Middleware)`.
2. `generateMetadata` on `app/(shop)/catalog/[sku]/page.tsx` (awaits `params`, reads the
   product, returns `title`, `description`, `alternates.canonical`, `openGraph`). Build
   table unchanged (`◐ /catalog/[sku]`). `curl -s /catalog/tea-01` shows, after
   `</head>` (inside `<body>`), `<title>Green tea</title>`, `<meta name="description"
   content="Buy Green tea for 450 cents."/>`, `og:title`, `og:description`, `og:image`,
   `og:type`; the HTTP answer is `200` with `x-nextjs-postponed: 1`. Placement depends on
   the `User-Agent`: with `-A facebookexternalhit/1.1` all of those tags are inside
   `<head>`; with `-A Googlebot/2.1` and with plain curl they come after `</head>`
   (Googlebot is not on the shipped HTML-limited list; the shipped
   `generate-metadata.md` says it runs JavaScript). With `title: { default: "Acme
   Orders", template: "%s | Acme Orders" }` in the root layout the product title becomes
   `Green tea | Acme Orders`; `/catalog` keeps `Acme Orders`.
3. Cache Components rule, on the one-page fixture `fx` (plain root layout, `cacheComponents`
   true, `generateMetadata` reading `(await headers()).get("x-tenant-id")`): `next build`
   fails with `Route "/about": Next.js encountered uncached or runtime data in
   `generateMetadata()`.`, `This route's metadata is blocked, but the rest of its content
   can be prerendered.` and three fixes: `[static]` a static `metadata` export, `[cache]`
   `"use cache"` in `generateMetadata()` (not for `connection()`), `[dynamic]` a marker
   component calling `await connection()` inside `<Suspense>`. With the marker the build
   passes (`◐ /about`); plain curl shows the title after `</head>`, a bot UA in `<head>`.
   Surprise: the same `generateMetadata` in `web-next` builds with no marker at all
   (`◐ /about`), because the root layout already has a dynamic hole (the tenant read in
   `<Suspense>`), so the page is not "otherwise fully prerenderable". Say so in 3.9.3.
4. `metadataBase`. Without it the server log prints `metadataBase property in metadata
   export is not set for resolving social open graph or twitter images, using
   "http://localhost:3291".` once and `og:image` is `http://localhost:3291/catalog/
   tea-01/opengraph-image-14t1q6?6c12496f21a21248`. With `metadataBase: new
   URL("https://shop.example.com")` the content is `https://shop.example.com/catalog/
   tea-01/opengraph-image-14t1q6?6c12496f21a21248`, and `alternates: { canonical:
   "/catalog/tea-01" }` renders `<link rel="canonical"
   href="https://shop.example.com/catalog/tea-01"/>` (relative values resolve against
   the base).
5. `opengraph-image.tsx` in `[sku]` (`alt`, `size = { width: 1200, height: 630 }`,
   `contentType = "image/png"`, default export awaiting `params`, `new ImageResponse(<div
   style={{ fontSize: 72, display: "flex", padding: 48 }}>...)`). Route table line `ƒ
   /catalog/[sku]/opengraph-image-14t1q6`; the page also emits `og:image:type`,
   `og:image:width` `1200`, `og:image:height` `630`, `og:image:alt`. `curl` of the hashed
   path: `200`, `content-type: image/png`, `cache-control: public, max-age=0,
   must-revalidate`, `identify` says `PNG 1200x630`, 7,485 bytes for the scratch text;
   the path without the hash suffix answers `404`; an unknown SKU also answers `200`
   with an image of the SKU text (the scratch code did `product?.name ?? sku`; the lab
   must decide: it uses the same fallback and says so). Clinic: two sibling `<span>`
   children without `display: "flex"` make the request fail: the connection closes
   with no status (`curl` prints `000`), the server log has `⨯ Error: failed to pipe
   response` and the cause `Expected <div> to have explicit "display: flex", "display:
   contents", or "display: none" if it has more than one child node.` The shipped
   `image-response.md` limits (flexbox subset, 500 KB bundle, `ttf`/`otf`/`woff` only)
   are cited, not run.
6. `robots.ts` and `sitemap.ts`. Build table `○ /robots.txt` and `○ /sitemap.xml`.
   `curl -si /robots.txt`: `200`, `content-type: text/plain`, `x-nextjs-cache: HIT`,
   `cache-control: public, max-age=0, must-revalidate`, body `User-Agent: *`, `Allow: /`,
   `Disallow: /backoffice`, `Disallow: /staff`, `Disallow: /api`, blank line, `Sitemap:
   https://shop.example.com/sitemap.xml`. `/sitemap.xml`: `content-type:
   application/xml`, a `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`
   with four `<url>` blocks (`/catalog` with `<changefreq>daily</changefreq>`, then
   `/catalog/tea-01`, `tea-02`, `cup-02`). Because the file is `○` the list was read at
   build time: a product published later (3.6.11) is absent. The variant `export default
   async function sitemap()` with `await connection()` as first line builds as `ƒ
   /sitemap.xml`, `cache-control: public, max-age=0, must-revalidate`, and no
   `x-nextjs-cache` header; the lab uses this variant.
7. JSON-LD. A `<script type="application/ld+json" dangerouslySetInnerHTML={{ __html:
   JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />` in the page renders `<script
   type="application/ld+json">{"@context":"https://schema.org","@type":"Product","name":
   "Green tea"}</script>` (the `<` replacement is from the shipped `json-ld.md`; the
   book does not run an attack, it shows the replacement on a name that contains `</script>`
   in a pure function test).
8. `<Image>` HTML. Three variants on one page (source 1600 x 1000, default config):
   (a) `fill` without `sizes`: `sizes="100vw"`, `srcSet` of eight widths `640` to `3840`
   (`deviceSizes`), `src` ending `w=3840&q=75`, `loading="lazy"`; (b) `fill` with
   `sizes="480px"`: `srcSet` of fifteen widths, `32, 48, 64, 96, 128, 256, 384` (the
   `imageSizes`) then the eight device sizes; (c) `width={300} height={188}` and no
   `sizes`: `srcSet` of two entries, `w=384 1x` and `w=640 2x`, `src` `w=640`. The
   product-page hero `<ProductImage hero />` with `fill`, `sizes="(max-width: 768px)
   100vw, 480px"` and `preload`: the HTML carries `<link rel="preload" as="image"
   imageSrcSet="/_next/image?url=%2Fproducts%2Ftea-01.jpg&w=640&q=75 640w, ..."
   imageSizes="(max-width: 768px) 100vw, 480px"/>` and the `<img>` has no `loading`
   attribute; `100vw` in the list keeps all eight device sizes. Next.js 16 string `src`
   without `width`, `height` or `fill` renders (with `sizes="100vw"`, no size
   attributes) and neither `next build` nor `next start` complained (the shipped doc
   says the props are required; `next dev` not run, so say only what was observed).
9. The optimizer. `curl -H "Accept: image/webp" "/_next/image?url=%2Fproducts%2F
   tea-01.jpg&w=640&q=75"`: `200`, `Content-Type: image/webp`, `Vary: Accept`,
   `Cache-Control: public, max-age=14400, must-revalidate`, `Content-Disposition:
   attachment; filename="tea-01.webp"`, `Content-Security-Policy: script-src 'none';
   frame-src 'none'; sandbox;`, `X-Nextjs-Cache: MISS`, then `HIT` on the second
   request; 2,204 bytes against the 68,685-byte JPEG (a flat gradient compresses far
   better than a photograph: say so; the lab's images are the same kind). `w=750`: 2,682
   bytes. `Accept: image/avif` or `image/png` alone returns `image/jpeg` (the default
   `formats` is only `image/webp`); with `images.formats: ["image/avif", "image/webp"]`
   the same request returns `image/avif` (1,577 bytes) for `Accept: image/avif,image/
   webp,*/*`, `image/webp` for `Accept: image/webp`, `image/jpeg` for `image/png`. The
   cache files are under `.next/cache/images/`. The proxy matcher of 3.8 excludes
   `/_next/image`; every request above passed the proxy where the matcher says so.
10. Refusals, all `400` with a one-line text body: `q=80` (not in `qualities`, default
    `[75]`): `"q" parameter (quality) of 80 is not allowed`; `w=700`: `"w" parameter
    (width) of 700 is not allowed`; no `q`: `"q" parameter (quality) is required`;
    `w=3840` is allowed (it is in `deviceSizes`) although the source is 1600 pixels
    wide; a missing file answers `404`. With the default config a local `url` with a
    query string (`/products/tea-01.jpg?v=2`) answers `400` `"url" parameter is not
    allowed`. With `images.localPatterns: [{ pathname: "/products/**", search: "" }]`
    the `/products/tea-01.jpg` request is `200` and `/favicon.ico` is `400`
    `"url" parameter is not allowed`. With `qualities: [60, 75]`, `q=60` is `200`,
    `q=80` is `400`.
11. Remote and private hosts. `url=https://example.com/a.jpg` with no `remotePatterns`:
    `400` `"url" parameter is not allowed` (refused before any fetch, so no network
    is needed). A page rendering `<Image src="https://images.example.com/tea.jpg"
    width={300} height={200} />` builds and renders in `next start` (HTML `srcSet`
    points at `/_next/image?url=https%3A%2F%2Fimages.example.com%2Ftea.jpg...`); the
    refusal arrives when the browser requests that URL (the shipped doc says dev shows
    an error earlier; dev not run). Local image server (a 10-line `node:http` file on
    `127.0.0.1:3299` returning the JPEG) with `remotePatterns: [{ protocol: "http",
    hostname: "127.0.0.1", port: "3299", pathname: "/**" }]`: `400` `"url" parameter is
    not allowed` while `dangerouslyAllowLocalIP` is false (the default), `200`
    `image/webp` after setting it to `true` and rebuilding; `example.com` stays `400`
    in both runs. The text of the 400 is the same for a pattern miss and a private-IP
    refusal: the writer must show both runs and say the message does not tell them apart.
12. Fonts, Google. `next/font/google` `Inter({ subsets: ["latin"], display: "swap" })`
    in the root layout builds on this machine (Next.js fetches `fonts.googleapis.com`
    during the build and honours `HTTPS_PROXY`); `.next/static/media/` gets seven
    `.woff2` files (one per subset range, the `latin` one named `...-s.p....woff2`, the
    `p` marks the preloaded file), the CSS has `@font-face{font-family:Inter;
    font-style:normal;font-weight:100 900;font-display:swap;src:url(../media/...woff2)
    format("woff2");unicode-range:...}` per range and a second face `Inter Fallback`
    with `src:local(Arial);ascent-override:90.44%;descent-override:22.52%;
    line-gap-override:0.0%;size-adjust:107.12%`. `<html>` gets `class="_0D_jrq_className"`.
    The preload is an HTTP header, not a tag: `link: </_next/static/media/5f7025a340c0f0da
    -s.p.27fa3ydrbgk29.woff2>; rel=preload; as="font"; crossorigin=""; type="font/woff2"`;
    the file itself answers `200`, `Content-Type: font/woff2`, `Cache-Control: public,
    max-age=31536000, immutable`, 48,260 bytes. Failure mode: `env HTTPS_PROXY=http://
    127.0.0.1:9 next build` (nothing listens there) fails in about 6 s with `Warning:
    Error while requesting resource`, `There was an issue establishing a connection while
    requesting https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap`
    and `Error: next/font: error: Failed to fetch Inter from Google Fonts. If you are
    offline or behind a proxy, self-host the font with next/font/local, or set HTTP_PROXY/
    HTTPS_PROXY so Next.js can reach fonts.googleapis.com.`
13. Fonts, local. `localFont({ src: "../src/fonts/Inter-latin.woff2", weight: "100
    900", display: "swap" })` (the file is Inter's `latin` woff2 from Google Fonts,
    `https://fonts.gstatic.com/s/inter/v21/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7.woff2`,
    48,368 bytes, SHA-256 `7607354f1c7c3affaa83d5efbc70b35528d5f4a9d2976f5537c21a5ffc9c
    aa90`, SIL Open Font License 1.1; the stylesheet request needs a desktop Chrome
    `User-Agent` to return woff2 URLs) builds in about 4.5 s with no network:
    `.next/static/media/Inter_latin-s.p.420__ss3dhcn3.woff2`, `@font-face{font-family:
    inter;src:url(...)format("woff2");font-display:swap;font-weight:100 900}` and
    `@font-face{font-family:inter Fallback;src:local(Arial);ascent-override:89.79%;
    descent-override:22.36%;line-gap-override:0.0%;size-adjust:107.89%}`.
14. i18n fixture `i18` (`app/[lang]/layout.tsx` is the root layout with `<html
    lang={await lang()}>`, `lang` imported from `next/root-params`,
    `generateStaticParams` returning `en` and `ja`; `src/i18n/messages.ts` with
    `hasLocale`, `notFound()` and dynamic `import("./en.json")`; page renders `<button>`
    with a message): the build table is `○ /_not-found`, `/[lang]` with children `◐
    /[lang]`, `○ /en`, `○ /ja`; `curl /en` gives `<html lang="en">` and `Add to cart`,
    `/ja` gives `<html lang="ja">` and `カートに入れる`, `/fr` answers `404`. JSON imports in a
    `.test.mts` run under the repo's `tsx --test` command (`import en from "./en.json"`
    passed). The lab cannot adopt `[lang]` (every route, the proxy matcher, the 3.8
    guards and 3.1-3.8 outputs move under `app/[lang]`), and a root `<html lang>` that
    reads `cookies()` or `headers()` breaks the blocking-prerender rule (3.5.7), so the
    lab keeps `<html lang="en">`, localises strings inside the existing `<Suspense>`
    boundaries, and 3.9.9 says plainly what is not solved. `next-intl`: `npm view
    next-intl version` is `4.17.2` (modified 2026-12-10), peer ranges include `next
    ^16.0.0` and `react ^19.0.0`; `npm install next-intl --dry-run` in a scratch copy
    reports `added 28 packages in 4s` and warns that two packages have install scripts
    (`@parcel/watcher`, `@swc/core`). Not installed, never run.
15. Not-found and SEO. `curl /catalog/nope` (and with `-A Googlebot/2.1`,
    `-A facebookexternalhit/1.1`) answers `200`; the document has `<title>Not found |
    Acme Orders</title>` and `<meta name="robots" content="noindex"/>`; a path outside
    any route (`/zzz`) answers `404`. 3.3.6 already says this; 3.9.2 and 3.9.5 point to
    it and add the `generateMetadata` angle, nothing more.
16. Network. From this container: `https://nextjs.org` answers `403` from the agent
    proxy; `https://fonts.googleapis.com` and `https://fonts.gstatic.com` are reachable
    (curl `200`) and `next build` fetched Inter from them (fact 12); the registry
    (`npm view`, `npm install --dry-run`) works; no other host was contacted
    (`example.com` and `images.example.com` are refused by Next.js before any fetch).
    The brief for this plan said fonts were unreachable; they were not, so the plan
    uses the real run and records the failure mode with a deliberately dead proxy.
    Crawlers are simulated only by `User-Agent` strings; no search engine, social
    network, Lighthouse run or browser was involved in any fact above.

Not verified (do not teach as fact without a run): `next dev` behaviour of everything
above (dev warnings for a missing `sizes`, the dev error for an unconfigured host, font
fallbacks in dev); how Chrome renders the `swap` flash and the fallback metrics (no
browser run; the writer may add one Playwright 1.63.0 / Chrome 158 run of
`document.fonts` as in 3.8, or leave it as a stated limit); what any crawler does with
the metadata; `twitter` cards; `generateViewport` and `themeColor`; `htmlLimitedBots`
overrides (named, not run); `images.formats` beyond fact 9; `unoptimized`, `loader`,
`dangerouslyAllowSVG`, `contentDispositionType`, `minimumCacheTTL`,
`maximumResponseBody`, `maximumRedirects`, `maximumDiskCacheSize` (named from the
shipped `image.md`, not run); `Accept-Language` negotiation with `negotiator` and
`@formatjs/intl-localematcher` (not installed: the lab's `pickLocale` is hand-written);
`next/root-params` inside `"use cache"`; `hreflang` through `alternates.languages`
(named, not run unless 3.9.9 adds a probe).

## Sections (15)

| # | Section | File | Anatomy item | Words |
| --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 3.9.01-why-this-matters.md | 1, 2 | 300 |
| 2 | The metadata API: `metadata` and `generateMetadata` | 3.9.02-metadata-api.md | 3 | 480 |
| 3 | Where the tags land: streaming metadata and Cache Components | 3.9.03-streaming-metadata.md | 3 | 440 |
| 4 | Social previews: Open Graph and `opengraph-image` | 3.9.04-open-graph-image.md | 3 | 420 |
| 5 | Search files: `robots.ts`, `sitemap.ts`, canonical URL, JSON-LD | 3.9.05-robots-sitemap-jsonld.md | 3 | 470 |
| 6 | `next/image`: the optimizer, `sizes`, `fill`, `preload` | 3.9.06-next-image.md | 3 | 520 |
| 7 | Who may be optimized: patterns, qualities, local IPs | 3.9.07-image-allowlists.md | 3 | 440 |
| 8 | `next/font`: self-hosting, `swap` and the fallback face | 3.9.08-next-font.md | 3 | 430 |
| 9 | Internationalization: locales, messages, `[lang]` | 3.9.09-internationalization.md | 3 | 480 |
| 10 | Guided lab A: product metadata, social image, robots, sitemap | 3.9.10-lab-metadata-seo.md | 4 | 480 |
| 11 | Guided lab B: product image, font and messages | 3.9.11-lab-image-font-messages.md | 4 | 480 |
| 12 | Clinic: wrong cards, blocked builds, hungry images | 3.9.12-common-mistakes.md | 5 | 300 |
| 13 | Exercises (6) | 3.9.13-exercises.md | 6 | 200 |
| 14 | Interview (12) and quiz (9) | 3.9.14-interview-quiz.md | 7, 8 | 500 |
| 15 | Summary, cheat sheet, answer key | 3.9.15-summary-answer-key.md | 9, 10 | 720 |

Total 6,660 prose words (headings count). Section ceilings are +10% of the target, but the
chapter hard cap is 7,000 (course/brief.md) and Chapter 3.8 ended at 6,998 after
trimming: writers must land on target, not on the ceiling, and say in the progress log
when they are above it; the orchestrator trims or moves budget before the chapter
passes 7,000. Part plan budget for 3.9 is 6,400; 6,660 is +4.1%, inside the 10% rule
(recorded in decisions.md). The shape follows 3.8: one core section per teachable
mechanism (eight, because the chapter has five technologies: metadata, SEO files, images,
fonts, messages), two short labs because the lab splits cleanly in two (head and search
files, then the assets) and each has its own probe script, then clinic, exercises,
interview with quiz, and one answers file. 3.9.14 holds questions only and 3.9.15 holds
all answers, as 3.7.14, 3.7.15, 3.8.14 and 3.8.15 do.

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2; a
step that does not apply gets one sentence. Examples live in `examples/3.9/` unless a
`web-next` path is named. Fixtures: `examples/3.9/meta-app/` (a small Next.js app,
`cacheComponents` and `partialPrefetching` true, own `node_modules` hard-linked from
`acme-orders/web-next` as 3.6, 3.7 and 3.8 did, `npm install` sentence as in 3.7.2, with
`variants/<name>` files swapped in by explicit `cp` lines the book prints, never an
environment switch and never `sed`), `examples/3.9/image-app/` (the `<Image>` variants
and `next.config` variants, a copy of `public/products/`, `local-image-server.mjs`),
`examples/3.9/font-app/` (Google and local variants, the woff2 file) and
`examples/3.9/i18n-app/` (the `[lang]` fixture). All runs use `next build` and `next
start` on a free port, with a probe that builds first and bounds every wait at 90 s
through a copy of `examples/3.8/proxy-app/` helper `probe-lib.sh` (`wait_for`,
`build_quiet`, `need_install`; copy it, do not reach across chapters). Ports: 3381 and
up (3.8 used 3281 to 3289, 3.7 used 3181; this plan's scratch used 3291 to 3299, which
the writers may also use because nothing is left running). Every probe is saved with
its output file, run twice and diffed; the varying parts (hash suffixes, dates, `time`
values) are listed in the progress log.

1. Why this matters, objectives, prerequisites (300). Scenario from fact 1 and 2: a
   shopper pastes a `/catalog/tea-01` link into a chat and the preview says "Acme Orders"
   with no picture, the same title as the home page; on a phone the hero (added in the
   lab) would download a 3,840-pixel-wide file, and a Japanese customer reads English
   only. Six objectives. Prerequisites 3.1.4 (async `params`), 3.3.6 (`notFound`, 200 plus
   `noindex`), 3.4.3 (request memoization, `cache`), 3.5.7 (blocking prerender), 3.7.5
   (`connection()`), 3.8.2 (the root proxy runs for the new routes). Chapter heading,
   `::: version` box (Node.js 26.14.0, Next.js 16.4.6, React 19.3.1, TypeScript 6.0.3,
   curl 8.5.0, ImageMagick version printed by `convert -version`, Inter font file source),
   and the network sentence (fact 16). No terms, no example.

2. The metadata API: `metadata` and `generateMetadata` (480). Motivation: the tags a
   crawler, a browser tab and a chat link-unfurler read are in the document, and the
   scaffold gives every URL the same ones (fact 1). Intuition: the luggage tag on each
   page; the layout writes the airline's name, the page writes the destination. Defines
   **metadata API** (the three ways Next.js builds `<head>` tags: the `metadata` object,
   `generateMetadata`, and file conventions; Server Components only), **`metadata`
   object** (static, in a `layout.tsx` or `page.tsx`), **`generateMetadata`** (async
   function that receives `{ params, searchParams }` as promises and a `parent`
   argument and returns the same shape) and **`title.template`** (as a sub-bullet of the
   same glossary row family: one row each for `metadata` and `generateMetadata`,
   `title.template` and `metadataBase` as rows too). Smallest example: static `metadata`
   with `title` and `description`; realistic: `generateMetadata` for `[sku]` (fact 2),
   product read through the memoised `getProduct` (3.4.3: the page and the metadata read
   it twice, one lookup; the shipped doc names React `cache`, `getProduct` is already
   synchronous in `web-next`, so say which applies and run only what is true). What-if
   runs, each saved: title template merged into `Green tea | Acme Orders` (fact 2), a
   page `title` overriding the layout one, `title.absolute` (named from the shipped doc,
   run once), the shallow merge of nested objects (`openGraph` in a page replaces the
   layout's `openGraph` wholesale: run it, the shipped doc says so, `Merging` section),
   `generateMetadata` for an unknown SKU returning `{ title: "Not found" }` (fact 15).
   Common mistakes: exporting both `metadata` and `generateMetadata` from one file (the
   shipped doc says not allowed; run it if the error is cheap, else cite), exporting
   either from a Client Component (the shipped doc: Server Components only; run it,
   the build error text is saved), forgetting `await params` (TypeScript catches it:
   cross-reference 3.1.4). Trade-off: static `metadata` where the text does not depend
   on data (cheapest), `generateMetadata` where it does. Performance and testing: keep
   the logic in a pure function (`productMetadata`, lab A) and unit-test it. Terms: metadata
   API, `metadata` object, `generateMetadata`, `title.template`, `metadataBase` (taught
   in 3.9.4 where it matters; defined here in one sentence and the row points to 3.9.4,
   or defined in 3.9.4 only: the writer of 3.9.4 owns that row).

3. Where the tags land: streaming metadata and Cache Components (440). Motivation: where
   in the HTML do the tags appear, and what does a crawler that does not run JavaScript
   see? Intuition: the label is stuck on the box after the box is already on the truck,
   unless the receiver cannot wait. Defines **streaming metadata** (Next.js sends the
   page shell first and appends the tags when `generateMetadata` resolves, so they
   arrive inside `<body>`) and **HTML-limited bot** (a client on the shipped
   `html-bots` list, matched by `User-Agent`, for which Next.js waits and puts the tags
   in `<head>`). Runs (fact 2): the same URL, three `User-Agent`s, a saved
   `head`/`after head` table. Say exactly what was and was not tested (strings only,
   no real crawler; the shipped doc says Googlebot runs JavaScript). `htmlLimitedBots`
   named with the shipped doc's warning about response time. Cache Components (fact 3):
   the `fx` fixture's build failure, quoted; the three fixes with one run each (static
   export, `"use cache"` on a title that reads only `params`, the `connection()` marker
   in `<Suspense>`); then the surprise that `web-next` does not hit the error because
   its root layout has a dynamic hole. Version box: streaming metadata added in 15.2.0
   (shipped version history), the Cache Components error text and the observation are
   16.4.6. Mistake: putting `await connection()` directly in the page (the shipped doc
   says it removes the static content from the shell; cite, do not run). Trade-off:
   streaming improves time to first byte, bots get the old blocking behaviour. Testing:
   a `curl -A` probe is the test. Terms: streaming metadata, HTML-limited bot.

4. Social previews: Open Graph and `opengraph-image` (420). Motivation: a pasted link
   renders a card made from `og:` tags and an image, and a relative image URL fails.
   Intuition: the cover of a book, chosen by the publisher, not by the reader. Defines
   **Open Graph** (the `og:` `<meta property>` convention that link previews read),
   **`metadataBase`** (the absolute origin Next.js resolves relative URLs in metadata
   against) and **`ImageResponse`** (from `next/og`: JSX with a flexbox CSS subset
   rendered to a PNG on the server; one sentence that it uses Satori underneath only if
   the shipped doc says so, it does) with **file-based metadata** (a file named
   `opengraph-image.tsx` beside a `page.tsx` becomes a route and the tags: one row).
   Runs: the `openGraph` field alone (fact 2), the warning without `metadataBase` and the
   `localhost` origin in `og:image` (fact 4), then the file convention (fact 5): route
   table line with the hash suffix, headers, `identify` output, the generated
   `og:image:*` tags, the `404` for the unhashed path. Mistake: two children with no
   `display: "flex"` (fact 5, a saved failing request). What-if: an unknown SKU (fact 5).
   Security: the text in the image comes from data, so it is escaped as JSX text, nothing
   more claimed. Performance: the response header `cache-control: public, max-age=0,
   must-revalidate` (observed); a CDN decision is Chapter 9.3. Trade-off: a static
   `opengraph-image.png` file versus the dynamic route. Terms: Open Graph, `metadataBase`,
   `ImageResponse`, file-based metadata.

5. Search files: `robots.ts`, `sitemap.ts`, canonical URL, JSON-LD (470). Motivation: a
   crawler asks for `/robots.txt` and `/sitemap.xml` before it reads pages, and the
   backoffice and the JSON API must not be offered. Intuition: the visitor's map at the
   building entrance and a "staff only" sign on some doors (a sign is not a lock; 3.8.9
   cross-referenced). Defines **`robots.txt`** (a plain-text file at the site root with
   crawl rules per `User-Agent`; advice, not access control), **sitemap** (an XML list of
   the URLs a site wants crawled), **canonical URL** (the one address a page declares as
   its main address, via `<link rel="canonical">`) and **structured data** with
   **JSON-LD** (machine-readable description of the page in a `<script type=
   "application/ld+json">`). Runs (facts 6, 7): the two route-table lines, both bodies
   saved, the static-at-build trap (a product published at runtime is missing; show it
   with the variant) and the `await connection()` fix with `ƒ`; the canonical tag from
   fact 4; JSON-LD output with the `<` replacement, run through a pure function with a
   name containing `</script>`. Cross-reference 3.3.6 (the `200` plus `noindex` answer),
   3.8.9 (a `Disallow` line is no authorisation) and 3.7.5 (`connection()`). Mistakes:
   listing `Disallow: /backoffice` as the protection (it is public text that names the
   path), a sitemap that lists the guarded paths. Trade-off: `sitemap.ts` versus a static
   `sitemap.xml`; large sitemaps and `generateSitemaps` named only. Testing: the entries
   builder is a pure function with a unit test (lab A). Terms: `robots.txt`, sitemap,
   canonical URL, structured data (JSON-LD).

6. `next/image`: the optimizer, `sizes`, `fill`, `preload` (520). Motivation: a 1600-pixel
   JPEG sent to a 390-pixel phone wastes bytes, and an image with no reserved space
   shifts the page when it arrives (layout shift is measured in Chapter 3.10; here the
   rule is "reserve the box"). Intuition: a tailor with a few standard sizes who cuts the
   cloth to the nearest one and remembers the cut. Defines **`next/image`** (the
   `<Image>` component: renders an `<img>` whose `srcset` points at the optimizer, lazy by
   default), **image optimizer** (the built-in `/_next/image?url=&w=&q=` route that
   resizes, recompresses to WebP and caches), **`srcset` and `sizes`** (HTML attributes: a
   list of candidate widths and a hint of the displayed width, so the browser picks one:
   defined here in two sentences), **`fill`** (the prop that makes the image fill a
   positioned parent) and **`preload`** (the Next.js 16 prop that adds a `<link
   rel="preload" as="image">`, replacing `priority`, deprecated since 16.0.0 per the
   shipped version history). Runs: the three variants of fact 8 as one saved table of
   `srcSet` widths; the optimizer response headers and MISS then HIT (fact 9); the
   `formats` change to AVIF (fact 9); the file sizes with the honest caveat. What-if:
   `sizes` absent gives `100vw`; `sizes="480px"` switches the candidate list to
   `imageSizes`; width and height give a `1x`/`2x` pair. Mistakes: `fill` in a parent
   without `position: relative` and a height (named from the shipped doc, run it if
   the page is cheap), `preload` on every image (it competes; use on the one above the
   fold). Trade-off: optimizer versus `unoptimized` and versus a CDN image service
   (named, Chapter 9.3). Performance: the work is done once per width and quality, then
   cached (`.next/cache/images`). Testing: assert the `srcset` in the HTML. Terms:
   `next/image`, image optimizer, `srcset` and `sizes`, `fill`, `preload` (prop).

7. Who may be optimized: patterns, qualities, local IPs (440). Motivation: the optimizer
   fetches a URL on the server and returns bytes; with no rules it is an open proxy.
   Intuition: the tailor only takes cloth from named suppliers. Defines **`localPatterns`**
   and **`remotePatterns`** (the allow-lists in `next.config.ts` `images` for local
   paths and remote URLs), **`qualities`** (the allowed `q` values, `[75]` by default
   since Next.js 16 per the shipped version history), **SSRF** (server-side request
   forgery: making a server fetch an address the attacker chose, often an internal one;
   one paragraph, depth in Chapter 8.5) and **`dangerouslyAllowLocalIP`** (default false).
   Runs (facts 10, 11): the refusals table (`q=80`, `w=700`, no `q`, the `?v=2` local
   URL, `/favicon.ico` under `localPatterns`); a remote URL with no pattern (400, before
   any fetch); the local image server with `remotePatterns` and the flag false then true
   (the same 400 text for both causes: report it); the page that renders `<Image
   src="https://images.example.com/...">` fine and fails at the optimizer (fact 11, with
   the dev-not-run note). Version box: `qualities` default, `dangerouslyAllowLocalIP`
   and `maximumRedirects` came with 16.0.0 (shipped history). Mistake: `search` omitted
   in a pattern (the shipped doc's good-to-know: omitting `search` allows every query
   string), a `hostname: "**"` pattern (named from the shipped doc, not run). Trade-off:
   an allow-list per supplier versus uploading images to your own storage. Security: the
   default is the safe one; turning the flag on is a decision about the private network
   (cross-reference Chapter 8.5). Testing: the refusals are the test. Terms:
   `localPatterns`, `remotePatterns`, `qualities`, SSRF, `dangerouslyAllowLocalIP`.

8. `next/font`: self-hosting, `swap` and the fallback face (430). Motivation: a web font
   hosted by a third party costs a connection and, while it loads, the browser either
   hides the text or shows a fallback that is then replaced and moves the layout.
   Intuition: a stand-in actor of the same height. Defines **`next/font`** (a build-time
   loader that downloads or reads a font file, serves it from your own origin with a
   hashed name and long cache lifetime, and generates the CSS class), **`font-display`**
   (the `@font-face` descriptor that says what to paint while the font loads; `swap`
   paints the fallback at once and swaps), **font subsetting** (shipping only the glyph
   ranges needed: `subsets: ["latin"]` and the `unicode-range` split in the generated CSS)
   and **fallback font adjustment** (the generated second `@font-face` with `size-adjust`
   and `*-override` descriptors that makes the stand-in match the web font's metrics).
   Runs: Google font (fact 12: seven files, the `@font-face` lines, the `Link` preload
   header, the immutable cache header, the class name); the failure with a dead proxy
   (fact 12); `next/font/local` (fact 13: no network, the fallback numbers). Network note
   in the text: fonts.googleapis.com was reachable here and is not in every build
   environment, which is the reason the lab uses the local form (Chapter 3.11's Docker
   build must not need the internet). What-if: `display: "optional"` and `"block"` named
   from the shipped `font.md`, `weight` as a range for a variable font. Mistakes: using
   `<link href="https://fonts.googleapis.com/...">` in the head (named: it bypasses all of
   the above), importing the font in each component (the shipped doc: one instance per
   call; define once and import the object). Security and privacy: self-hosting means no
   request to the font host from the visitor's browser (the shipped doc states it).
   Terms: `next/font`, `font-display`, font subsetting, fallback font adjustment.

9. Internationalization: locales, messages, `[lang]` (480). Motivation: a Japanese customer
   reads an English-only storefront; strings, number formats and the `lang` attribute all
   depend on the visitor's language. Intuition: a menu printed in several languages, with
   a host who asks which one you want. Defines **internationalization** (i18n: making the
   app able to serve several languages and regions) with **localization** (the
   translated content itself), **locale** (reuse 2.5.1's inline definition; the glossary
   has no row, so this section adds `locale` as a row pointing to 2.5.1 as origin),
   **message catalogue** (a JSON object per locale mapping a key to a translated string;
   called "messages" in the Part plan), and **`Accept-Language`** (the request header in
   which the browser lists preferred languages with weights). Runs: the `i18-app` fixture
   from the shipped guide (fact 14: route table with `/en` and `/ja` prerendered, `<html
   lang>` per locale, `/fr` is 404 through `hasLocale` and `notFound()`); the `lang`
   attribute through `next/root-params`; the dictionary loaded by dynamic `import()`
   (1.8.4) so the other locale's file is not loaded. The hand-written `pickLocale`
   (pure: parse `Accept-Language`, pick the best supported locale, default `en`) with a
   unit-test table (full code in lab B). Number and date formats come from `Intl`
   (cross-reference 1.4.5 and 1.4.7), not from messages. Says what the lab does not do
   and why (fact 14: no `[lang]` migration; `<html lang>` stays `en`; a reader who needs
   it applies the fixture). `next-intl` named: what it adds (plurals and ICU message
   syntax, routing helpers, a plugin for `next.config`), the dry-run facts (28 packages,
   two install scripts, peers cover Next 16), not installed and not run: decision recorded
   in decisions.md. Mistakes: reading `cookies()` in the root layout for `lang` (the 3.5.7
   rule: cross-reference), a message key present in `en.json` and missing from
   `ja.json` (the lab test compares key sets), hard-coded plural text. Trade-off: locale
   in the path (shareable, cacheable, indexable, `hreflang` named) versus a cookie
   (invisible to crawlers). Version box: `next/root-params` stable use in the 16.4.6
   shipped guide. Terms: internationalization (and localization), locale, message
   catalogue, `Accept-Language`; `next-intl` named only.

10. Guided lab A: product metadata, social image, robots, sitemap (480). Steps with the
    real output after each (see Lab, part A): (1) pure `src/seo/site.ts`,
    `src/seo/productMetadata.ts`, `src/seo/sitemapEntries.ts` with `test/seo.test.mts`
    (the JSON-LD escaper included); (2) root layout `metadataBase`, `title.template`;
    (3) `[sku]/page.tsx` `generateMetadata` and the JSON-LD `<script>`; (4)
    `opengraph-image.tsx`; (5) `robots.ts` and `sitemap.ts` (dynamic, `connection()`);
    (6) `probe-lab-a.sh`: build (table lines for `opengraph-image-...`, `robots.txt`,
    `ƒ /sitemap.xml`, `/catalog/[sku]` unchanged), curl matrix over three `User-Agent`s
    and the four generated routes. Ends with the new `npm test` total and the typecheck.

11. Guided lab B: product image, font and messages (480). Steps (see Lab, part B): (1)
    three product JPEGs in `public/products/` and the provenance command; (2)
    `next.config.ts` `images.localPatterns`; (3) `src/ui/ProductImage.tsx` and its use on
    the product page; (4) `src/fonts/Inter-latin.woff2` plus the licence file and the
    root layout `localFont`; (5) `src/i18n/en.json`, `ja.json`, `messages.ts`,
    `getLocale.ts`, the product page strings in `<Suspense>`, `test/i18n.test.mts`;
    (6) `probe-lab-b.sh`: build, `srcSet` and `<link rel="preload">` in the HTML,
    optimizer `200`/`400`/`404` matrix, the font CSS and `Link` header, `locale=ja`
    cookie versus `Accept-Language` versus nothing, three outcomes. Ends with the new
    `npm test` total, typecheck, `npm run build:web-next`, and the root `.gitignore`
    check that `.next` stays ignored.

12. Clinic: wrong cards, blocked builds, hungry images (300). Debugging walkthroughs,
    broken code under `examples/3.9/broken/` or the fixtures, symptom, diagnosis,
    fix, all run: (1) the `opengraph-image` with two children and no `display: flex`
    (fact 5); (2) the `generateMetadata` that reads `headers()` on a page that is
    otherwise static (fact 3); (3) the relative `og:image` pointing at `localhost`
    (fact 4); (4) `q=80` and `w=700` 400s from a hand-written URL (fact 10); (5) a
    remote `<Image>` with no pattern and a local server behind `dangerouslyAllowLocalIP`
    (fact 11); (6) a sitemap frozen at build (fact 6); (7) the Google font build that
    needs the network (fact 12). Sub-items already taught in a core section are one
    paragraph each with a pointer.

13. Exercises (200). Six, two guided, two independent, two challenge, each with a starter
    under `examples/3.9/exercises/` and a test beside it that also runs on the solution
    (`SOLUTION=1`, as 3.7.13 and 3.8.13): (a) guided: add `twitter` card fields to
    `productMetadata` (pure, test); (b) guided: add a `Disallow` rule and a canonical
    entry to the robots rules builder; (c) independent: a `sizes` string for a three-column
    grid and an assertion over the rendered `srcSet`; (d) independent: extend
    `pickLocale` to match a language-only request (`ja-JP` to `ja`) and a quality tie;
    (e) challenge: a product whose name contains `</script>` and a JSON-LD builder that
    survives it; (f) challenge: allow-list a second image path and prove, with the
    optimizer, which URLs are allowed and which refused (a table). Real starter and
    solution runs saved to `examples/3.9/exercises-output.txt`.

14. Interview (12) and quiz (9) (500). Questions only; answers go to 3.9.15 (copied from a
    draft file deleted afterwards, the 3.6.14 method, each answer re-checked against a
    saved output). Interview topics: `metadata` versus `generateMetadata`; why the tags
    are in `<body>` for some clients; the Cache Components build error and its three
    fixes; `metadataBase`; robots as advice not security; why `sitemap.ts` froze;
    `sizes` and what it changes; what the optimizer protects against and why `q=80`
    fails; `dangerouslyAllowLocalIP`; why `next/font` self-hosts and what the fallback
    adjustment does; where `lang` comes from under Cache Components; what `next-intl`
    adds. Quiz: nine, three code questions (a `srcSet` width list from a given `sizes`,
    a `curl -A` head/body table, a 400-or-200 table for six optimizer URLs) answered
    from saved outputs, no answers in the file.

15. Summary, cheat sheet, further reading and Answer Key (720). Summary; a one-page
    cheat-sheet as a `text` block (house precedent 3.8.15; keep bullets and tables under
    the 25% cap, summary links exempt); caveats (not run: `next dev`, Chrome rendering of
    `swap`, any crawler, `twitter`, `generateViewport`, `unoptimized`/loaders/SVG,
    `next-intl`, `hreflang`); further reading: shipped docs paths named, nextjs.org URLs
    copied from the installed docs' own links and marked "not fetched"; solutions for
    the six exercises (re-run with `SOLUTION=1`), the 12 interview and 9 quiz answers.

## Terms

Owns (matches course/plans/part-03.md section 3): metadata API (`metadata`,
`generateMetadata`, `openGraph`; `twitter` is named only, see Scope), sitemap,
`robots.txt`, `sitemap.ts`, `robots.ts`, `next/image` (including `remotePatterns`,
`localPatterns`, `sizes`), `next/font`, font subsetting, `font-display`,
internationalization (`next-intl` named only; `locale`, `messages`).

Term amendments to the Part plan table (taught here and nowhere else in Part 03; record
in decisions.md): `metadataBase`, `title.template`, streaming metadata, HTML-limited bot
(3.9.2, 3.9.3); Open Graph, `ImageResponse`, file-based metadata (3.9.4); canonical URL,
structured data (JSON-LD) (3.9.5); image optimizer, `srcset` and `sizes`, `fill`,
`preload` (prop) (3.9.6); `qualities`, `dangerouslyAllowLocalIP`, SSRF (3.9.7; one
paragraph, Chapter 8.5 owns the depth); fallback font adjustment (3.9.8);
localization, message catalogue, `Accept-Language` (3.9.9). The Part plan's "messages"
is taught as "message catalogue"; the section says "messages" is the folder and key name
(`messages.ts`, the `t()` lookup). `locale` has no glossary row today (2.5.1 and 1.4.5
define it inline): 3.9.9 adds one and names 2.5.1 as the first use.

Cross-references (defined elsewhere, not redefined): async `params` 3.1.4; the `metadata`
export in the scaffold 3.1.6; request-time APIs, `cookies()`, `headers()` 3.2.5; streaming,
`<Suspense>` and `notFound()` with its `200` plus `noindex` answer 3.3 (3.3.6); static
shell and dynamic hole 3.4.7; request memoization 3.4.3; `"use cache"` 3.5.3; blocking
prerender 3.5.7; `connection()` 3.7.5; Route Handler 3.7.2; Proxy and the matcher 3.8.2,
3.8.3; Proxy is not the boundary 3.8.9; dynamic `import()` 1.8.4; `Intl.NumberFormat`
1.4.5 and `Intl.DateTimeFormat` 1.4.7; locale as app-wide state 2.5. Forward references
only (one plain sentence, no teaching): Core Web Vitals, LCP and layout shift, and
`web-vitals` measurement 3.10; security headers, the Docker build and self-hosting 3.11;
XSS 8.3; SSRF 8.5; CDNs and image services 9.3. Use "Chapter 8.5" (not "Section") for
Parts 07 and later.

Glossary rows to add (one per owned term, sorted, in the section that defines it):
`metadata API`, `metadata object`, `generateMetadata`, `title.template` (3.9.2),
`streaming metadata`, `HTML-limited bot` (3.9.3), `metadataBase`, `Open Graph`,
`ImageResponse`, `file-based metadata` (3.9.4), `robots.txt` (with `robots.ts`),
`sitemap` (with `sitemap.ts`), `canonical URL`, `structured data (JSON-LD)` (3.9.5),
`next/image`, `image optimizer`, `srcset and sizes`, `fill (next/image)`, `preload
(next/image)` (3.9.6), `localPatterns and remotePatterns`, `qualities`, `SSRF`,
`dangerouslyAllowLocalIP` (3.9.7), `next/font`, `font-display`, `font subsetting`,
`fallback font adjustment` (3.9.8), `internationalization (i18n)`, `localization`,
`locale`, `message catalogue`, `Accept-Language` (3.9.9). The proxy-related word "matcher"
and the `Proxy (Next.js)` rows already exist (3.8) and are not touched.

## Lab

Part plan row 3.9 is followed, with the recorded deviations below. `web-next` after 3.9:

Part A (3.9.10):

- creates `src/seo/site.ts` (`SITE_URL`, a constant, `https://shop.example.com`),
  `src/seo/productMetadata.ts` (pure: `productMetadata(product)` returning the `Metadata`
  object for a product, and `productJsonLd(product)` returning the escaped JSON string),
  `src/seo/sitemapEntries.ts` (pure: `sitemapEntries(products)` and `robotsRules`),
  `app/(shop)/catalog/[sku]/opengraph-image.tsx`, `app/robots.ts`, `app/sitemap.ts`
  (`await connection()`, fact 6);
- changes `app/layout.tsx` (`metadataBase`, `title: { default, template }`, keeps the
  existing description and `<html lang="en">`) and `app/(shop)/catalog/[sku]/page.tsx`
  (`generateMetadata`, JSON-LD script; behaviour for an unknown SKU unchanged: `notFound()`);
- tests `test/seo.test.mts` (title and canonical, entries for the three products,
  `Disallow` lines, the `</script>` escape; about 6 tests).

Part B (3.9.11):

- creates `public/products/{tea-01,tea-02,cup-02}.jpg` (1600 x 1000, made with the
  ImageMagick command the section prints; the three files are committed, the reader does not
  need ImageMagick), `src/ui/ProductImage.tsx` (`fill`, `sizes`, `preload` for the
  hero), `src/fonts/Inter-latin.woff2` and `src/fonts/OFL.txt` (the licence text,
  required by the OFL for redistribution), `src/i18n/en.json`, `src/i18n/ja.json`,
  `src/i18n/messages.ts` (pure: `Locale`, `isLocale`, `pickLocale`, `t`),
  `src/i18n/getLocale.ts` (reads the `locale` cookie, then `Accept-Language`, through
  `cookies()` and `headers()`; request-time, used only inside `<Suspense>`);
- changes `next.config.ts` (`images.localPatterns: [{ pathname: "/products/**", search:
  "" }]`; `qualities` stays at its default `[75]`, said in one sentence), `app/layout.tsx`
  (`localFont` with `display: "swap"`, class on `<html>`) and `app/(shop)/catalog/[sku]/
  page.tsx` (`ProductImage` and message lookups for the price label and the availability
  fallback inside the existing `<Suspense>`);
- tests `test/i18n.test.mts` (`pickLocale` table, `en` and `ja` have the same keys, `t`
  falls back to `en`; about 5 tests);
- gates after both parts: `npm test` is 281 plus the new tests (about 292; the 3.9.11
  writer records the exact total), `npm run typecheck` clean, `npm run build:web-next`
  passes; no new dependency, `acme-orders/package.json` and `web-next/package.json`
  unchanged.

Must already exist (all true after 3.8): `cacheComponents` and `partialPrefetching` true,
`app/layout.tsx` with the `metadata` export and the tenant read in `<Suspense>`,
`app/(shop)/catalog/[sku]/page.tsx` (async page, `getProduct`, `<Suspense>` around
`getAvailability`), `src/products/listProducts.ts` with `tea-01`, `tea-02`, `cup-02`,
`proxy.ts` with the lookahead matcher.

Examples: `examples/3.9/meta-app/`, `examples/3.9/image-app/`, `examples/3.9/font-app/`,
`examples/3.9/i18n-app/` (fixtures with `variants/` and probes, 3.9.2 to 3.9.9),
`examples/3.9/broken/`, `examples/3.9/clinic/`, `examples/3.9/lab/` (probe-lab-a.sh,
probe-lab-b.sh, gates.sh), `examples/3.9/exercises/`, `examples/3.9/solutions/`,
`examples/3.9/quiz/`.

### Deviations from the Part plan row 3.9 (record in decisions.md)

1. "`next/font` for one Google font": the lab uses `next/font/local` with Inter's `latin`
   woff2 committed under `src/fonts/`. `next/font/google` works here (fact 12) and is
   taught and run in `font-app`, but it needs the internet at every `next build`, and
   Chapter 3.11's Docker build and any offline CI would fail (fact 12 shows the exact
   error). The Part plan row says "changes layout to use `next/font`", which holds.
2. i18n: "`next-intl` (named only, one install line, two `messages/en.json` /
   `messages/ja.json` files": `next-intl` is named and not installed (decided, see
   Decisions); the files are `src/i18n/en.json` and `ja.json` (the Part plan's own file
   list), read by a hand-written lookup, and the `[lang]` pattern is taught in a fixture,
   not applied to `web-next` (fact 14).
3. "one `dangerouslyAllowLocalIP` example": satisfied in 3.9.7 with a local image server
   and the flag false then true, in `image-app`, not in `web-next` (the lab leaves the
   flag at its default).
4. "`font-display: swap` CSS check": the check is `grep` over the built CSS for the
   generated `@font-face` (facts 12, 13), not a browser run.
5. "`<Image fill>` for the product hero": done, with `sizes` and `preload`; `localPatterns`
   is added to `next.config.ts` (the Part row does not list the file; it is a one-line
   change and the section teaches why).
6. "`generateMetadata` per product, OpenGraph image, `robots.ts`, `sitemap.ts`": done as
   specified; the sitemap is dynamic (`connection()`) because products can be published at
   runtime (3.6.11), which the Part row does not say.
7. Two lab sections instead of one (3.8 had one), and eight core sections; chapter budget
   6,660 against the Part plan's 6,400 (+4.1%, inside the 10% rule).

## Decisions taken in this plan (also in course/decisions.md)

- next-intl: named only, not installed. Reason: `npm install next-intl --dry-run` adds 28
  packages and two install scripts (fact 14), it brings a `next.config` plugin and its
  own request-config and routing conventions that would collide with the 3.8 `proxy.ts`
  matcher and the 3.5 blocking-prerender rule in ways this chapter cannot teach in
  budget, and the lab's need (two JSON files and a lookup) is 40 lines. The Part plan
  allowed install "unless a real run shows a small install is cheap and safe"; the run
  shows it is neither small nor script-free. Revisit only if a later chapter needs ICU
  plurals.
- Lab font is local (deviation 1); the Google form is taught from a real run.
- The `[lang]` root-param pattern is taught from the shipped guide with a fixture run
  and not adopted in `web-next`; `<html lang>` stays `en` (deviation 2).
- Sitemap in the lab is dynamic (deviation 6).

## Versions

Rows of course/versions.md the `::: version` box uses: Node.js 26.14.0; Next.js 16.4.6;
React / react-dom 19.3.1; TypeScript 6.0.3; curl 8.5.0 (named where it matters, as in 3.7
and 3.8). Not in versions.md yet and to add by the 3.9.1 writer with the command that
printed each value (3.6 review lesson): ImageMagick (`convert -version`, used once to make
the product JPEGs and the scratch image; not a reader requirement) and the Inter font
file (v21 woff2 from `fonts.gstatic.com`, SHA-256 in fact 13, SIL OFL 1.1). `sharp` is
the optimizer's image library inside Next.js (present in `node_modules/sharp`; the book
may say "bundled by Next.js" only after the writer reads the installed `package.json`
dependency lines and quotes them). `next-intl` 4.17.2 is quoted from `npm view` on
2026-12-12 and listed as "named, not installed" in versions.md. Chrome and Playwright
are not used unless a section adds the optional `document.fonts` run; if it does, the
same session adds the rows.

Version-sensitive facts to flag with `::: version` in the text: streaming metadata added
in 15.2.0 (shipped history); `generateMetadata` and `metadata` introduced in 13.2.0
(shipped history; one clause only); `qualities` default `[75]`, `preload` prop,
`priority` deprecated, `dangerouslyAllowLocalIP` and `maximumRedirects` in 16.0.0, and
`maximumResponseBody` in 16.1.2, `maximumDiskCacheSize` in 16.1.7 (shipped `image.md`
history; name only what a run used); the Cache Components `generateMetadata` error and
the three fixes (observed on 16.4.6); the head-versus-body placement and the
`User-Agent` dependence (observed, 16.4.6); the `Link` header preload for fonts and the
size-adjusted fallback face (observed); `next/root-params` usage (from the shipped
guide, run on 16.4.6); a string `src` rendering without `width`, `height` or `fill` (an
observation that differs from the shipped prop table).

## Docs

Installed with Next.js 16.4.6 (nextjs.org unreachable on 2026-12-12; read from
`acme-orders/web-next/node_modules/next/dist/docs/`):

- `01-app/01-getting-started/12-images.md`, `13-fonts.md`, `14-metadata-and-og-images.md`
- `01-app/03-api-reference/04-functions/generate-metadata.md` (fields, streaming metadata,
  With Cache Components, ordering, merging, unsupported metadata, version history),
  `image-response.md` (limits), `generate-viewport.md`, `generate-image-metadata.md`,
  `generate-sitemaps.md`, `next-root-params.md`
- `01-app/03-api-reference/03-file-conventions/01-metadata/` `opengraph-image.md`,
  `robots.md`, `sitemap.md`, `manifest.md`, `app-icons.md`
- `01-app/03-api-reference/02-components/image.md` (props, configuration options,
  version history) and `font.md`
- `01-app/02-guides/internationalization.md`, `json-ld.md`
- `01-app/03-api-reference/05-config/01-next-config-js/` `htmlLimitedBots.md`
  and `images.md` (the component's own options are in `02-components/image.md`; `font.md`
  is beside it)

Public URLs for Further reading are taken from the links the installed docs themselves
contain (for example `app/api-reference/functions/generate-metadata`,
`app/api-reference/components/image`, `app/getting-started/images`,
`app/guides/internationalization`) and stated as not fetched, as in 3.6.15, 3.7.15 and
3.8.15. The Google Fonts, `fonts.gstatic.com` and npm facts were fetched or run on
2026-12-12 and are named as such.

## Notes for section writers

Lessons carried over from reviews/chapter-3.6.md, 3.7.md and 3.8.md (all apply):

- Every probe builds itself first and bounds every wait; copy `probe-lib.sh` as above. Run
  probes as `bash script.sh` (a probe's `setsid ... &` server pid is only usable from a
  script). Start the server in its own process group, kill it by that pid (`kill --
  -"$server"`), never `pkill -f`. This container has no `ss`: check the port with a
  `curl` before every start. A stale `next-server` from an earlier run answers on the
  port and serves the old build (this plan hit it): every probe checks the port is free
  first and kills only the pid it started. Re-run each probe twice and diff.
- Qualify claims: `next build` then `next start`, Node.js 26.14.0, Next.js 16.4.6, curl
  with a `User-Agent` string (no real crawler, no real social network, no browser unless a
  section adds one). Do not generalise past 16.4.6. Where a run contradicts the shipped
  docs (the `<Image>` without `width` and `height`, the exact-pattern cases if any
  appear), report the observation and say the docs differ; do not pick a side.
- Byte counts and `identify` sizes belong to the images the writer makes: re-run and
  replace. The images are flat gradients: say that real photographs compress less.
- Hash-named things (`opengraph-image-14t1q6?6c12496f21a21248`, font file names,
  `_0D_jrq_className`, `x-nextjs-cache`) can differ between the fixture and the lab (the
  path differs) and between machines; print what the run printed, run twice, and list
  what varies in the progress log.
- The Google font runs need network at build; record them with the date, and say a
  reader behind a firewall will see the failure of fact 12 instead.
- No cumulative `sed` chains printed as if cumulative; a probe edit is a line in the
  probe script and the book prints the script's lines. Use explicit `cp variants/...`.
- Word counts include headings; ceilings are +10% of the section target and the chapter
  hard cap is 7,000. Wrap prose at 88 columns. Tables only for comparisons (the three
  `srcSet` variants, the refusals); at most 25% bullets and tables per teaching section;
  the 3.9.15 cheat sheet is a code block or a short table, not a list of bullets.
- The 3.8 proxy runs for every route this chapter adds (`/robots.txt`, `/sitemap.xml`,
  the image route, `/products/*.jpg`) except where its matcher excludes (`_next/static`,
  `_next/image`, `favicon.ico`). If a lab probe ever shows the proxy interfering (for
  example the `x-tenant-id` header on a static file), say so and cross-reference 3.8.3.
- Unsafe-looking items are fixtures: the local image server binds `127.0.0.1` only and
  serves one file; the `dangerouslyAllowLocalIP` run is a fixture, never lab code.
- Fonts and images committed to the repo need their provenance in the section (source URL,
  date, licence for the font); no binary file other than the three JPEGs and the woff2 is
  added.
