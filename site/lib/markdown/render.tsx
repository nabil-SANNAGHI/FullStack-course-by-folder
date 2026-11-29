// hast -> React elements. Book-specific elements map to components; everything else
// renders as plain HTML. No raw HTML string is ever injected.
import type { Root } from "hast";
import { toJsxRuntime, type Components } from "hast-util-to-jsx-runtime";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { BookLink, Callout, CodeBlock, Heading, TableWrap } from "@/components/prose";

const components = {
  a: BookLink,
  aside: Callout,
  codeblock: CodeBlock,
  table: TableWrap,
  h2: (props: object) => <Heading level={2} {...props} />,
  h3: (props: object) => <Heading level={3} {...props} />,
} as unknown as Partial<Components>;

export function renderTree(tree: Root) {
  return toJsxRuntime(tree, { Fragment, jsx, jsxs, components });
}
