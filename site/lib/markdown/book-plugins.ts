// Remark (Markdown tree) and rehype (HTML tree) plugins that turn the book's
// conventions into semantic HTML:
//   remarkBook: drops the chapter/section headings (the page renders them), shifts
//     ### -> h2, groups callouts into <aside>, wraps "Figure X.Y.Z:" captions with
//     their diagram in <figure>, and highlights code blocks.
//   rehypeCrossRefs: turns "Section 2.4.3", "Chapters 2.1 and 2.2", "Figure 2.1.1",
//     "Part 03" into links, or marks them "not yet published".
import type { Code, Heading, Nodes, Paragraph, Parent, Root, RootContent } from "mdast";
import type { Element, ElementContent, Root as HastRoot, Text as HastText } from "hast";
import { toString as mdToString } from "mdast-util-to-string";
import { visit, SKIP } from "unist-util-visit";
import { CLOSE_COMMENT, OPEN_COMMENT } from "./preprocess.ts";
import { highlight } from "./highlight.ts";

const CODE_TITLE = /^(?:\/\/|--|#) (file|excerpt): (.+)$/;
const CAPTION = /^Figure (\d+\.\d+\.\d+): /;

export type RemarkBookOptions = { file: string; warn?: (message: string) => void };

type CustomNode = {
  type: string;
  data: { hName: string; hProperties?: Record<string, unknown>; hChildren?: unknown[] };
  children?: RootContent[];
};

function custom(node: CustomNode) {
  return node as unknown as RootContent;
}

function groupCallouts(parent: Parent, file: string) {
  const result: RootContent[] = [];
  let open: { type: string; children: RootContent[] } | null = null;
  for (const child of parent.children as RootContent[]) {
    if (child.type === "html") {
      const value = child.value.trim();
      const start = OPEN_COMMENT.exec(value);
      if (start) {
        open = { type: start[1]!, children: [] };
        continue;
      }
      if (value === CLOSE_COMMENT) {
        if (!open) throw new Error(`${file}: callout close without open`);
        result.push(
          custom({
            type: "callout",
            data: {
              hName: "aside",
              hProperties: { className: ["callout"], dataCallout: open.type },
            },
            children: open.children,
          }),
        );
        open = null;
        continue;
      }
    }
    (open ? open.children : result).push(child);
  }
  // A marker inside a list item or blockquote would end up here unclosed.
  if (open) throw new Error(`${file}: callout "${open.type}" must start and end at top level`);
  parent.children = result as Parent["children"];
}

function wrapFigures(root: Root) {
  const result: RootContent[] = [];
  const children = root.children;
  for (let i = 0; i < children.length; i += 1) {
    const node = children[i]!;
    const next = children[i + 1];
    if (node.type === "code" && next?.type === "paragraph") {
      const caption = CAPTION.exec(mdToString(next));
      if (caption) {
        const id = `figure-${caption[1]!.replaceAll(".", "-")}`;
        result.push(
          custom({
            type: "figure",
            data: { hName: "figure", hProperties: { id, className: ["figure"] } },
            children: [
              node,
              custom({
                type: "figcaption",
                data: { hName: "figcaption" },
                children: (next as Paragraph).children as RootContent[],
              }),
            ],
          }),
        );
        i += 1;
        continue;
      }
    }
    result.push(node);
  }
  root.children = result;
}

async function highlightCode(root: Root) {
  const jobs: Promise<void>[] = [];
  visit(root, "code", (node: Code, index, parent) => {
    if (!parent || index === undefined) return;
    const tag = node.lang ?? "";
    let code = node.value;
    let title: string | null = null;
    let titleKind: string | null = null;
    const firstLine = code.split("\n", 1)[0]!;
    const titleMatch = CODE_TITLE.exec(firstLine);
    if (titleMatch) {
      titleKind = titleMatch[1]!;
      title = titleMatch[2]!.trim();
      code = code.slice(firstLine.length + 1);
    }
    const lines = code.split("\n");
    const commandLines = new Set<number>();
    if (tag === "text" && lines[0]?.startsWith("$ ")) {
      lines.forEach((line, i) => {
        if (line.startsWith("$ ")) commandLines.add(i + 1);
      });
    }
    const variant = commandLines.size > 0 ? "terminal" : tag === "diagram" ? "diagram" : "code";
    const placeholder = custom({
      type: "codeblock",
      data: {
        hName: "codeblock",
        hProperties: {
          dataLang: tag || "text",
          dataTitle: title ?? undefined,
          dataTitleKind: titleKind ?? undefined,
          dataVariant: variant,
          dataCode: code,
        },
      },
    });
    parent.children[index] = placeholder as never;
    jobs.push(
      highlight(code, tag, commandLines).then((pre) => {
        (placeholder as unknown as CustomNode).data.hChildren = [pre];
      }),
    );
    return SKIP;
  });
  await Promise.all(jobs);
}

export function remarkBook(options: RemarkBookOptions) {
  return async (root: Root) => {
    // The page header shows "Chapter X.Y" and the section title.
    root.children = root.children.filter(
      (node) => !(node.type === "heading" && (node.depth === 1 || node.depth === 2)),
    );
    visit(root, "heading", (node: Heading) => {
      node.depth = Math.max(2, node.depth - 1) as Heading["depth"];
    });

    groupCallouts(root, options.file);
    // Callout comments are handled; any other raw HTML is shown as text, never
    // injected into the page.
    visit(root, "html", (node, index, parent) => {
      if (!parent || index === undefined) return;
      options.warn?.(`${options.file}: raw HTML shown as text: ${node.value.slice(0, 40)}`);
      const text = { type: "text" as const, value: node.value };
      parent.children[index] = (
        parent.type === "root" ? { type: "paragraph", children: [text] } : text
      ) as never;
    });
    wrapFigures(root);
    await highlightCode(root);
  };
}

// ---------------------------------------------------------------------------
// Cross-references

export type RefTarget = { href: string; label: string } | { pending: string } | null;
export type ResolveRef = (kind: "Section" | "Chapter" | "Figure" | "Part", id: string) => RefTarget;

const NUM = String.raw`\d+(?:\.\d+)*`;
const REFERENCE = new RegExp(
  String.raw`\b(Section|Chapter|Figure|Part)s?\s+(${NUM})` +
    String.raw`((?:(?:,\s*|,?\s+(?:and|or|to)\s+|\s*[-–]\s*)${NUM}\b)*)`,
  "g",
);
const SKIP_TAGS = new Set(["a", "code", "pre", "h1", "h2", "h3", "h4", "figcaption", "codeblock"]);

function linkify(value: string, resolve: ResolveRef): ElementContent[] | null {
  const out: ElementContent[] = [];
  let last = 0;
  for (const match of value.matchAll(REFERENCE)) {
    const kind = match[1] as "Section" | "Chapter" | "Figure" | "Part";
    // The first number sits right after "Section(s) " and its whitespace.
    const firstAt = match.index + match[0].length - (match[3] ?? "").length - match[2]!.length;
    const numbers = [{ id: match[2]!, at: firstAt }];
    const restAt = firstAt + match[2]!.length;
    for (const n of (match[3] ?? "").matchAll(new RegExp(NUM, "g"))) {
      numbers.push({ id: n[0], at: restAt + n.index });
    }
    numbers.forEach(({ id, at }, i) => {
      const target = resolve(kind, id);
      if (!target) return;
      // The first link also covers the word ("Section 2.4.3"): a bigger click target.
      const from = i === 0 ? match.index : at;
      const to = at + id.length;
      if (from > last) out.push({ type: "text", value: value.slice(last, from) });
      const children: ElementContent[] = [{ type: "text", value: value.slice(from, to) }];
      out.push(
        "href" in target
          ? {
              type: "element",
              tagName: "a",
              properties: { href: target.href, className: ["xref"], title: target.label },
              children,
            }
          : {
              type: "element",
              tagName: "span",
              properties: { className: ["xref-pending"], title: target.pending },
              children,
            },
      );
      last = to;
    });
  }
  if (last === 0) return null;
  if (last < value.length) out.push({ type: "text", value: value.slice(last) });
  return out;
}

export function rehypeCrossRefs(resolve: ResolveRef) {
  return (tree: HastRoot) => {
    visit(tree, (node, index, parent) => {
      if (node.type === "element" && SKIP_TAGS.has(node.tagName)) return SKIP;
      if (node.type !== "text" || !parent || index === undefined) return;
      const replacement = linkify((node as HastText).value, resolve);
      if (!replacement) return;
      parent.children.splice(index, 1, ...(replacement as never[]));
      return index + replacement.length;
    });
  };
}

export type { Nodes };
