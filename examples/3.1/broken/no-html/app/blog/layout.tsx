import type { ReactNode } from "react";

export default function BlogLayout({ children }: { children: ReactNode }) {
  return (
    <section data-layout="blog">
      <nav>Blog archive</nav>
      {children}
    </section>
  );
}
