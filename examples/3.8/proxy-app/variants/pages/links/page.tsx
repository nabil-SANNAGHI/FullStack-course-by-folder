// file: examples/3.8/proxy-app/variants/pages/links/page.tsx
import Link from "next/link";

export default function Links() {
  return (
    <nav>
      <Link href="/catalog">Catalog</Link> <Link href="/note">Note</Link>
    </nav>
  );
}
