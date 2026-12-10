export const instant = false;

import { cacheTag } from "next/cache";
import { headers } from "next/headers";

async function getCounterFor(label: string): Promise<number> {
  "use cache";
  cacheTag("counter");
  const res = await fetch(`http://localhost:3130/cached-counter?label=${label}`);
  const data = (await res.json()) as { counter: number };
  return data.counter;
}

export default async function KeyPage() {
  await headers();
  const first = await getCounterFor("a");
  const again = await getCounterFor("a");
  const other = await getCounterFor("b");
  return (
    <ul>
      <li data-key="a" data-value={first} />
      <li data-key="a2" data-value={again} />
      <li data-key="b" data-value={other} />
    </ul>
  );
}
