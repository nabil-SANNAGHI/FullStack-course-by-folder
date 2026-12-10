import type { ReactNode } from "react";

export default function BlogTemplate({ children }: { children: ReactNode }) {
  return <div data-template="blog">{children}</div>;
}
