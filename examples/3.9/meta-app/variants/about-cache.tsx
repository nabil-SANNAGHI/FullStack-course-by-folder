// file: examples/3.9/meta-app/variants/about-cache.tsx
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  "use cache";
  return { title: "About acme" };
}

export default function About() {
  return <main>About the shop</main>;
}
