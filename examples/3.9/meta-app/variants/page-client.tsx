// file: examples/3.9/meta-app/variants/page-client.tsx
"use client";

import type { Metadata } from "next";

export const metadata: Metadata = { title: "From a Client Component" };

export default function SkuPage() {
  return <h1>Client page</h1>;
}
