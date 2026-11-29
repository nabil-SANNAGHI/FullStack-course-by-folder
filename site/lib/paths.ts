// The site reads the book from the repository it lives in. REPO_ROOT can point the
// build at another checkout (for example in CI); the default is the parent folder.
import path from "node:path";

export const REPO_ROOT = path.resolve(process.env.REPO_ROOT ?? path.join(process.cwd(), ".."));
export const BOOK_DIR = path.join(REPO_ROOT, "book");
export const OUTLINE_FILE = path.join(REPO_ROOT, "course", "outline.md");
export const GLOSSARY_FILE = path.join(REPO_ROOT, "course", "glossary.md");

// Optional: "https://github.com/<owner>/<repo>/blob/main" adds "View source" links.
export const SOURCE_URL = process.env.SOURCE_URL?.replace(/\/$/, "") ?? null;
