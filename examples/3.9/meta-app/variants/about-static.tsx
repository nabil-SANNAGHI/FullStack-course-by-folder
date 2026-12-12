// file: examples/3.9/meta-app/variants/about-static.tsx
import type { Metadata } from "next";

export const metadata: Metadata = { title: "About acme" };

export default function About() {
  return <main>About the shop</main>;
}
