// file: examples/3.9/meta-app/variants/page-absolute.tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "Green tea" },
  openGraph: { title: "Green tea" },
};

export default function SkuPage() {
  return <h1>Green tea</h1>;
}
