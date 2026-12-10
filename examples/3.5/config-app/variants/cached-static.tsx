import { cacheTag } from "next/cache";

async function getCounter(): Promise<number> {
  "use cache";
  cacheTag("counter");
  const res = await fetch("http://localhost:3130/cached-counter");
  const data = (await res.json()) as { counter: number };
  return data.counter;
}

export default async function Page() {
  const counter = await getCounter();
  return <p data-counter={counter}>Counter {counter}</p>;
}
