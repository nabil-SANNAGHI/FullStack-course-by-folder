import { Suspense } from "react";
import { cacheTag } from "next/cache";
import { headers } from "next/headers";

async function getCounter(): Promise<number> {
  "use cache";
  cacheTag("counter");
  const res = await fetch("http://localhost:3130/cached-counter");
  const data = (await res.json()) as { counter: number };
  return data.counter;
}

async function Visitor() {
  const agent = (await headers()).get("user-agent") ?? "unknown";
  return <p data-agent>Agent {agent}</p>;
}

export default function ShellPage() {
  return (
    <main>
      <h1>Acme catalog</h1>
      <Suspense fallback={<p>Loading visitor</p>}>
        <Visitor />
      </Suspense>
    </main>
  );
}
