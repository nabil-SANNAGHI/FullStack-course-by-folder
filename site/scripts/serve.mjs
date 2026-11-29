// Serves out/ like a static host would: /path/ -> /path/index.html, missing files
// -> 404.html. Usage: npm start (after npm run build). PORT defaults to 3000.
import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..", "out");
const base = process.env.SITE_BASE_PATH ?? "";
const port = Number(process.env.PORT ?? 3000);
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml",
  ".svg": "image/svg+xml", ".ico": "image/x-icon", ".wasm": "application/wasm",
  ".woff2": "font/woff2", ".png": "image/png", ".pf_meta": "application/octet-stream",
};

function resolveFile(urlPath) {
  let p = decodeURIComponent(urlPath);
  if (base && p.startsWith(base)) p = p.slice(base.length) || "/";
  const file = path.join(root, path.normalize(p));
  if (!file.startsWith(root)) return null; // path traversal
  for (const candidate of [file, path.join(file, "index.html"), `${file}.html`]) {
    try {
      if (statSync(candidate).isFile()) return candidate;
    } catch {}
  }
  return null;
}

createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  // Directory without a trailing slash: redirect, as static hosts do.
  if (!url.pathname.endsWith("/") && !path.extname(url.pathname)) {
    const dir = resolveFile(`${url.pathname}/`);
    if (dir) {
      res.writeHead(308, { Location: `${url.pathname}/${url.search}` }).end();
      return;
    }
  }
  const file = resolveFile(url.pathname);
  const status = file ? 200 : 404;
  const body = file ?? path.join(root, "404.html");
  res.writeHead(status, { "Content-Type": TYPES[path.extname(body)] ?? "application/octet-stream" });
  createReadStream(body).pipe(res);
}).listen(port, () => {
  console.log(`Serving ${path.relative(process.cwd(), root)}/ at http://localhost:${port}${base}/`);
});
