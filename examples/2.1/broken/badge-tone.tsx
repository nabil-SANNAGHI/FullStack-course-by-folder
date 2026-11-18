// file: examples/2.1/broken/badge-tone.tsx
import type { ReactNode } from "react";

type BadgeProps = Readonly<{
  tone: "info" | "warning";
  children: ReactNode;
}>;

function Badge({ tone, children }: BadgeProps) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export const typo = <Badge tone="error">Sold out</Badge>;
