// file: examples/3.9/meta-app/variants/about-headers.tsx
import type { Metadata } from "next";
import { headers } from "next/headers";

export async function generateMetadata(): Promise<Metadata> {
  const tenant = (await headers()).get("x-tenant-id") ?? "acme";
  return { title: `About ${tenant}` };
}

export default function About() {
  return <main>About the shop</main>;
}
