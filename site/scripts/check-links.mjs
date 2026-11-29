// Checks the built site in out/: every internal href/src points to a file that exists,
// and every #fragment points to an id on the target page. Run after npm run build.
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import path from "node:path";

const out = path.resolve(import.meta.dirname, "..", "out");
const base = process.env.SITE_BASE_PATH ?? "";
if (!existsSync(out)) {
  console.error("check-links: out/ does not exist; run npm run build first.");
  process.exit(1);
}

const pages = readdirSync(out, { recursive: true })
  .map(String)
  .filter((f) => f.endsWith(".html"));
const idsCache = new Map();

function idsOf(file) {
  if (!idsCache.has(file)) {
    const html = readFileSync(file, "utf8");
    idsCache.set(file, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  }
  return idsCache.get(file);
}

function targetFile(urlPath) {
  let p = urlPath;
  if (base) {
    if (!p.startsWith(base)) return { error: `missing base path ${base}` };
    p = p.slice(base.length) || "/";
  }
  const file = path.join(out, decodeURIComponent(p));
  if (p.endsWith("/")) return { file: path.join(file, "index.html") };
  if (existsSync(file) && statSync(file).isFile()) return { file };
  return { file: `${file}.html` };
}

const decode = (s) => s.replaceAll("&amp;", "&").replaceAll("&quot;", '"');
const broken = [];
let checked = 0;
for (const page of pages) {
  const pageFile = path.join(out, page);
  const html = readFileSync(pageFile, "utf8");
  for (const m of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const url = decode(m[1]);
    if (/^(https?:|mailto:|data:|\/\/)/.test(url)) continue;
    checked += 1;
    const [pathPart, fragment] = url.split("#");
    let file = pageFile;
    if (pathPart) {
      if (!pathPart.startsWith("/")) {
        broken.push(`${page}: relative URL ${url}`);
        continue;
      }
      const target = targetFile(pathPart.split("?")[0]);
      if (target.error || !existsSync(target.file)) {
        broken.push(`${page}: ${url} -> ${target.error ?? "no such file"}`);
        continue;
      }
      file = target.file;
    }
    if (fragment && file.endsWith(".html") && !idsOf(file).has(decodeURIComponent(fragment))) {
      broken.push(`${page}: ${url} -> no element with id "${fragment}"`);
    }
  }
}

for (const line of broken) console.log(line);
console.log(`check-links: ${pages.length} pages, ${checked} internal links, ${broken.length} broken.`);
if (broken.length > 0) process.exitCode = 1;
