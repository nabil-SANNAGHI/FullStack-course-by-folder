// file: examples/2.1/solutions/ex-badge.tsx
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

type BadgeProps = Readonly<{
  tone: "info" | "warning"; // a literal union: any other string fails to compile
  children: ReactNode;
}>;

function Badge({ tone, children }: BadgeProps) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

console.log(renderToStaticMarkup(<Badge tone="warning">Low stock</Badge>));
console.log(renderToStaticMarkup(<Badge tone="info">New</Badge>));
