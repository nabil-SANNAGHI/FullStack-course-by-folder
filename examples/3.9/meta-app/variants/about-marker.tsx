// file: examples/3.9/meta-app/variants/about-marker.tsx
import type { Metadata } from "next";
import { headers } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";

export async function generateMetadata(): Promise<Metadata> {
  const tenant = (await headers()).get("x-tenant-id") ?? "acme";
  return { title: `About ${tenant}` };
}

async function Marker() {
  await connection();
  return null;
}

export default function About() {
  return (
    <main>
      About the shop
      <Suspense>
        <Marker />
      </Suspense>
    </main>
  );
}
