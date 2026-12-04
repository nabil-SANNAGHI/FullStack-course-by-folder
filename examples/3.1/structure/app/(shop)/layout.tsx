import type { ReactNode } from "react";

export default function ShopLayout({ children }: { children: ReactNode }) {
  return (
    <section data-layout="shop">
      <nav>Shop navigation</nav>
      {children}
    </section>
  );
}
