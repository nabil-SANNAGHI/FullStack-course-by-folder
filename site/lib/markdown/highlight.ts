// Build-time syntax highlighting with Shiki (the TextMate grammars VS Code uses), so
// tsx gets full JSX + TypeScript colors and the browser receives no highlighter code.
// Shiki emits both theme colors per token as an inline style
// ("--shiki-light:#D73A49;--shiki-dark:#F97583", about 45 bytes, thousands of times
// per page, and again in the React payload). The whole book uses about 10 color
// pairs, so each pair becomes a short class ("c-d73a49-f97583") and tokenCss()
// writes the few rules a page needs. The theme toggle still needs no re-render.
import { createHighlighter, type Highlighter } from "shiki";
import type { Element, Root } from "hast";
import { visit } from "unist-util-visit";

const LANGS = [
  "tsx", "typescript", "javascript", "json", "bash", "css", "html", "sql", "yaml",
  "markdown", "docker", "diff", "nginx",
] as const;

// Book fence tag -> Shiki language. "text", "diagram" and "mermaid" stay plain.
const ALIASES: Record<string, string> = {
  ts: "typescript",
  mts: "typescript",
  tsx: "tsx",
  js: "javascript",
  mjs: "javascript",
  jsx: "tsx",
  json: "json",
  bash: "bash",
  sh: "bash",
  shell: "bash",
  css: "css",
  html: "html",
  sql: "sql",
  yaml: "yaml",
  yml: "yaml",
  markdown: "markdown",
  md: "markdown",
  dockerfile: "docker",
  diff: "diff",
  nginx: "nginx",
};
const PLAIN = new Set(["", "text", "diagram", "mermaid", "plaintext"]);

let highlighter: Promise<Highlighter> | null = null;

function getHighlighter() {
  highlighter ??= createHighlighter({
    themes: ["github-light", "github-dark"],
    langs: [...LANGS],
  });
  return highlighter;
}

export function shikiLang(tag: string): string {
  if (PLAIN.has(tag)) return "text";
  const lang = ALIASES[tag];
  if (!lang) throw new Error(`no highlighter for code fence language "${tag}"`);
  return lang;
}

// Returns the <pre> element. Lines in `commandLines` (1-based) get class "cmd", so
// terminal blocks can style the "$ command" lines.
export async function highlight(code: string, tag: string, commandLines: Set<number>) {
  const shiki = await getHighlighter();
  const root = shiki.codeToHast(code, {
    lang: shikiLang(tag),
    themes: { light: "github-light", dark: "github-dark" },
    defaultColor: false,
    transformers: [
      {
        line(node, line) {
          if (commandLines.has(line)) this.addClassToHast(node, "cmd");
        },
      },
    ],
  }) as Root;
  const pre = root.children.find((n): n is Element => n.type === "element");
  if (!pre) throw new Error("Shiki returned no <pre> element");
  delete pre.properties.style; // background comes from the site's CSS
  visit(pre, "element", (node: Element) => {
    const style = node.properties.style;
    if (typeof style !== "string") return;
    const pair = TOKEN_STYLE.exec(style);
    if (!pair) return;
    delete node.properties.style;
    const cls = `c-${pair[1]!.toLowerCase()}-${pair[2]!.toLowerCase()}`;
    const existing = node.properties.class ?? node.properties.className;
    node.properties.className = [...(existing ? [String(existing)] : []), cls];
    delete node.properties.class;
  });
  return pre;
}

const TOKEN_STYLE = /^--shiki-light:#([0-9a-f]{3,8});--shiki-dark:#([0-9a-f]{3,8})$/i;
export const TOKEN_CLASS = /^c-([0-9a-f]{3,8})-([0-9a-f]{3,8})$/;

// CSS for the token classes used on one page: light by default, dark when the OS
// prefers dark (unless the reader chose light) or the reader chose dark.
export function tokenCss(classes: Iterable<string>) {
  const light: string[] = [];
  const dark: string[] = [];
  for (const cls of [...new Set(classes)].sort()) {
    const m = TOKEN_CLASS.exec(cls);
    if (!m) continue;
    light.push(`.${cls}{color:#${m[1]}}`);
    dark.push(`.${cls}{color:#${m[2]}}`);
  }
  if (light.length === 0) return "";
  const darkRules = dark.join("");
  return (
    light.join("") +
    `@media (prefers-color-scheme:dark){:root:not([data-theme=light]) ${darkRules.replaceAll("}.", "}:root:not([data-theme=light]) .")}}` +
    `:root[data-theme=dark] ${darkRules.replaceAll("}.", "}:root[data-theme=dark] .")}`
  );
}
