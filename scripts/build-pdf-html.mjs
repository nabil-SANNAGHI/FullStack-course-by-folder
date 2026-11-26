// file: scripts/build-pdf-html.mjs
// Builds a PDF of the book without LaTeX: Pandoc writes one styled HTML file, then
// headless Chrome (or Chromium / Edge) prints it to PDF. Callouts get colored boxes.
//
// Usage (from the repository root):
//   node scripts/build-pdf-html.mjs                       -> build/book.pdf
//   BOOK_DIR=book/02-react node scripts/build-pdf-html.mjs -> build/02-react.pdf
//   OUT_FILE=build/x.pdf CHROME=/path/to/chrome node scripts/build-pdf-html.mjs
//
// Requirements: Pandoc, and Google Chrome, Chromium or Microsoft Edge.
// KEEP_HTML=1 also keeps the intermediate HTML next to the PDF.
// Code colors: HIGHLIGHT_STYLE (pygments, tango, kate, ...) and TSX_LANG (see
// scripts/pandoc/code-languages.lua).
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync, renameSync }
  from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { listBookFiles } from "./lib/book.mjs";

const root = path.resolve(import.meta.dirname, "..");
process.chdir(root);

const bookDir = process.env.BOOK_DIR ?? "book";
const defaultName = bookDir === "book" ? "book" : path.basename(bookDir);
const outFile = path.resolve(process.env.OUT_FILE ?? `build/${defaultName}.pdf`);

function fail(message) {
  console.error(`build-pdf-html: ${message}`);
  process.exit(1);
}

function hasCommand(command) {
  try {
    execFileSync(command, ["--version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function findChrome() {
  const candidates = [
    process.env.CHROME,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  for (const name of ["google-chrome", "chromium", "chromium-browser"]) {
    if (hasCommand(name)) return name;
  }
  return null;
}

if (!hasCommand("pandoc")) fail("pandoc is not installed.");
const chrome = findChrome();
if (!chrome) fail("no Chrome, Chromium or Edge found; set CHROME=/path/to/browser.");

const files = await listBookFiles(bookDir);
if (files.length === 0) fail(`no Markdown files under ${bookDir}/.`);

const css = `
@page { size: A4; margin: 18mm 16mm; }
body { font-family: Georgia, "Times New Roman", serif; font-size: 10.5pt;
  line-height: 1.5; color: #1a1a1a; max-width: none; margin: 0; padding: 0; }
h1 { font-size: 20pt; page-break-before: always; border-bottom: 2px solid #333;
  padding-bottom: 4pt; }
h1.title { page-break-before: avoid; font-size: 24pt; text-align: center;
  border: none; margin-top: 30%; }
h2 { font-size: 14pt; margin-top: 22pt; color: #222; }
h3 { font-size: 11.5pt; }
pre, code { font-family: Menlo, Consolas, monospace; }
pre { font-size: 7.6pt; line-height: 1.35; background: #f5f5f3; border: 1px solid #ddd;
  padding: 6pt 8pt; white-space: pre; overflow: hidden; page-break-inside: avoid; }
code { font-size: 9pt; } pre code { font-size: inherit; }
div.tip, div.warning, div.version, div.interview, div.exercise {
  border-left: 4px solid #888; background: #fafafa; padding: 4pt 10pt; margin: 10pt 0;
  page-break-inside: avoid; }
div.tip { border-color: #2e7d32; } div.warning { border-color: #c62828; }
div.version { border-color: #1565c0; } div.interview { border-color: #6a1b9a; }
div.exercise { border-color: #ef6c00; }
div.tip::before { content: "Tip"; } div.warning::before { content: "Warning"; }
div.version::before { content: "Version note"; }
div.interview::before { content: "Interview"; }
div.exercise::before { content: "Exercise"; }
div.tip::before, div.warning::before, div.version::before, div.interview::before,
div.exercise::before { font-weight: bold; font-family: Helvetica, Arial, sans-serif;
  font-size: 8.5pt; text-transform: uppercase; letter-spacing: .05em; display: block; }
nav#TOC { page-break-after: always; }
nav#TOC ul { list-style: none; padding-left: 14pt; } nav#TOC > ul { padding-left: 0; }
table { border-collapse: collapse; font-size: 9pt; }
td, th { border: 1px solid #ccc; padding: 3pt 6pt; }
`;

const work = mkdtempSync(path.join(tmpdir(), "book-pdf-"));
try {
  const cssPath = path.join(work, "book.css");
  const htmlPath = path.join(work, "book.html");
  writeFileSync(cssPath, css);

  const today = new Date().toISOString().slice(0, 10);
  const subtitle = bookDir === "book"
    ? `Built ${today}`
    : `${defaultName}, built ${today}`;
  execFileSync("pandoc", [
    ...files,
    "--from", "markdown",
    "--standalone",
    "--toc",
    "--toc-depth=2",
    "--embed-resources",
    "--lua-filter", "scripts/pandoc/code-languages.lua",
    "--syntax-highlighting", process.env.HIGHLIGHT_STYLE ?? "pygments",
    "--css", cssPath,
    "--metadata", "title=Senior Full-Stack Developer: The Complete Course",
    "--metadata", `subtitle=${subtitle}`,
    "--output", htmlPath,
  ], { stdio: "inherit" });

  mkdirSync(path.dirname(outFile), { recursive: true });
  execFileSync(chrome, [
    "--headless=new",
    "--disable-gpu",
    "--no-pdf-header-footer",
    `--print-to-pdf=${outFile}`,
    `file://${htmlPath}`,
  ], { stdio: "ignore" });
  if (!existsSync(outFile)) fail("the browser did not write the PDF.");

  if (process.env.KEEP_HTML) {
    renameSync(htmlPath, outFile.replace(/\.pdf$/, ".html"));
  }
  console.log(`build-pdf-html: wrote ${path.relative(root, outFile)} from ` +
    `${files.length} file(s).`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
