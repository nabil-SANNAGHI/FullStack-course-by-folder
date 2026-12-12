// file: examples/3.9/meta-app/variants/page-both.tsx
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Static" };

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Dynamic" };
}

export default function SkuPage() {
  return <h1>Both exports</h1>;
}
