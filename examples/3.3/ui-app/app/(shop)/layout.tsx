import type { ReactNode } from "react";

export default function ShopLayout({ children }: { children: ReactNode }) {
  return (
    <div data-layout="shop">
      <header>Acme shop</header>
      {children}
      <footer>Free delivery over 40 EUR</footer>
    </div>
  );
}
