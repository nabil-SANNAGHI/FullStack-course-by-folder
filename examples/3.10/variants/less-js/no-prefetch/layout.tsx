// file: examples/3.10/variants/less-js/no-prefetch/layout.tsx
import type { ReactNode } from "react";
import Link from "next/link";

export default function ShopLayout({ children }: { children: ReactNode }) {
  return (
    <div className="shop">
      <header className="site-header">
        <Link href="/">Acme Orders</Link>
        <Link href="/catalog" prefetch={false}>Catalog</Link>
        <Link href="/cart">Cart</Link>
      </header>
      {children}
      <footer>Free delivery over 40 EUR</footer>
    </div>
  );
}
