export const instant = false;

import { cacheTag } from "next/cache";
import { headers } from "next/headers";

async function getCounter(): Promise<number> {
  "use cache";
  cacheTag("counter");
  const res = await fetch("http://localhost:3130/cached-counter");
  const data = (await res.json()) as { counter: number };
  return data.counter;
}

export default async function HomePage() {
  await headers();
  const counter = await getCounter();
  return <p data-counter={counter}>Counter {counter}</p>;
}