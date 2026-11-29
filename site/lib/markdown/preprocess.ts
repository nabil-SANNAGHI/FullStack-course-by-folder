// The book writes callouts as Pandoc fenced divs:
//   ::: version
//   text
//   :::
// CommonMark has no such syntax. Before parsing, each marker line outside code
// fences becomes an HTML comment (<!--callout:version--> / <!--/callout-->), which
// CommonMark keeps as its own node even without blank lines around it. The remark
// plugin in book-plugins.ts then groups the nodes between the two comments.
export const CALLOUT_TYPES = ["tip", "warning", "version", "interview", "exercise"] as const;
export type CalloutType = (typeof CALLOUT_TYPES)[number];

const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})/;
const OPEN = /^::: ?([a-z]+)\s*$/;
const CLOSE = /^:::\s*$/;

export const OPEN_COMMENT = /^<!--callout:([a-z]+)-->$/;
export const CLOSE_COMMENT = "<!--/callout-->";

export function preprocess(source: string, file = "<source>"): string {
  const out: string[] = [];
  let fence: string | null = null;
  let open: { type: string; line: number } | null = null;
  const lines = source.split(/\r?\n/);
  lines.forEach((line, index) => {
    const lineNo = index + 1;
    if (fence !== null) {
      const close = /^ {0,3}(`{3,}|~{3,})\s*$/.exec(line);
      if (close && close[1]![0] === fence[0] && close[1]!.length >= fence.length) {
        fence = null;
      }
      out.push(line);
      return;
    }
    const fenceOpen = FENCE_OPEN.exec(line);
    if (fenceOpen) {
      fence = fenceOpen[1]!;
      out.push(line);
      return;
    }
    const marker = OPEN.exec(line);
    if (marker) {
      const type = marker[1]!;
      if (!(CALLOUT_TYPES as readonly string[]).includes(type)) {
        throw new Error(`${file}:${lineNo}: unknown callout type "${type}"`);
      }
      if (open) throw new Error(`${file}:${lineNo}: callouts cannot be nested`);
      open = { type, line: lineNo };
      out.push(`<!--callout:${type}-->`);
      return;
    }
    if (CLOSE.test(line)) {
      if (!open) throw new Error(`${file}:${lineNo}: ":::" closes no callout`);
      open = null;
      out.push(CLOSE_COMMENT);
      return;
    }
    out.push(line);
  });
  if (open !== null) {
    const { type, line } = open as { type: string; line: number };
    throw new Error(`${file}:${line}: callout "${type}" is never closed`);
  }
  return out.join("\n");
}
