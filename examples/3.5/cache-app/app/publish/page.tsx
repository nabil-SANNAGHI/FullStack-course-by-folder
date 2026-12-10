export const instant = false;

import { cacheTag } from "next/cache";
import { headers } from "next/headers";
import { publishCounter } from "./actions";

async function getCounter(): Promise<number> {
  "use cache";
  cacheTag("counter");
  const res = await fetch("http://localhost:3130/cached-counter");
  const data = (await res.json()) as { counter: number };
  return data.counter;
}

export default async function PublishPage() {
  await headers();
  const counter = await getCounter();
  return (
    <form action={publishCounter}>
      <p data-counter={counter}>Counter {counter}</p>
      <button type="submit">Publish</button>
    </form>
  );
}
