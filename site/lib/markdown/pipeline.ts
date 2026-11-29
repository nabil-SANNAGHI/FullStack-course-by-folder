// Markdown -> HTML tree (hast) for one section, plus its table of contents and a
// plain-text description. Rendering to React happens in render.tsx, so this module
// stays testable with node:test.
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import type { Element, Root } from "hast";
import { toString as hastToString } from "hast-util-to-string";
import { visit } from "unist-util-visit";
import { preprocess } from "./preprocess.ts";
import { TOKEN_CLASS, tokenCss } from "./highlight.ts";
import { rehypeCrossRefs, remarkBook, type ResolveRef } from "./book-plugins.ts";
import type { Book } from "../content.ts";

export type TocItem = { id: string; text: string; depth: 2 | 3 };

export function bookResolver(book: Book): ResolveRef {
  return (kind, id) => {
    const depth = id.split(".").length;
    if (kind === "Section" && depth === 3) {
      const s = book.sectionById.get(id);
      if (s) return { href: s.href, label: `${s.id} ${s.title}` };
      if (book.planned.sections.has(id)) return { pending: `Section ${id} is not published yet` };
    }
    if (kind === "Chapter" && depth === 2) {
      const c = book.chapters.get(id);
      if (c) return { href: c.href, label: `Chapter ${c.id}: ${c.title}` };
      if (book.planned.chapters.has(id)) return { pending: `Chapter ${id} is not published yet` };
    }
    if (kind === "Figure" && depth === 3) {
      const s = book.figures.get(id);
      if (s) return { href: `${s.href}#figure-${id.replaceAll(".", "-")}`, label: `Figure ${id}` };
    }
    if (kind === "Part" && depth === 1) {
      const part = book.parts.find((p) => p.number === Number(id));
      if (part && part.written.length > 0) return { href: part.href, label: `Part ${part.id}: ${part.title}` };
      if (part) return { pending: `Part ${part.id} (${part.title}) is not published yet` };
    }
    return null;
  };
}

export type ProcessOptions = {
  file: string;
  resolve: ResolveRef;
  warn?: (message: string) => void;
};

export async function processMarkdown(source: string, options: ProcessOptions) {
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkBook, { file: options.file, warn: options.warn })
    .use(remarkRehype)
    .use(rehypeSlug)
    .use(rehypeCrossRefs, options.resolve);
  const tree = (await processor.run(processor.parse(preprocess(source, options.file)))) as Root;

  const toc: TocItem[] = [];
  const tokenClasses: string[] = [];
  let description = "";
  visit(tree, "element", (node: Element) => {
    const cls = node.properties.className;
    if (Array.isArray(cls)) {
      for (const c of cls) if (TOKEN_CLASS.test(String(c))) tokenClasses.push(String(c));
    }
    if ((node.tagName === "h2" || node.tagName === "h3") && typeof node.properties.id === "string") {
      toc.push({ id: node.properties.id, text: hastToString(node), depth: node.tagName === "h2" ? 2 : 3 });
    }
    if (!description && node.tagName === "p") {
      description = hastToString(node).replace(/\s+/g, " ").trim();
    }
  });
  if (description.length > 180) description = `${description.slice(0, 177).replace(/\s\S*$/, "")}...`;
  return { tree, toc, description, css: tokenCss(tokenClasses) };
}
