export const instant = false;

import { cacheLife } from "next/cache";
import { headers } from "next/headers";

async function getCounter(): Promise<number> {
  "use cache";
  cacheLife("seconds");
  const res = await fetch("http://localhost:3130/cached-counter");
  const data = (await res.json()) as { counter: number };
  return data.counter;
}

export default async function Page() {
  await headers();
  const counter = await getCounter();
  return <p data-counter={counter}>Counter {counter}</p>;
}
