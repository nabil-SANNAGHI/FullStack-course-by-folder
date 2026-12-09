import type { ReactNode } from "react";

export default function EmptyLayout({ children }: { children: ReactNode }) {
  return <div data-empty="true">{children}</div>;
}
