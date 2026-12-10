import { Suspense } from "react";
import { cacheLife } from "next/cache";
import { connection } from "next/server";

async function getCounter(): Promise<number> {
  "use cache: remote";
  cacheLife("minutes");
  const res = await fetch("http://localhost:3130/remote");
  const data = (await res.json()) as { counter: number };
  return data.counter;
}

async function Counter() {
  await connection();
  const counter = await getCounter();
  return <p data-counter={counter}>Counter {counter}</p>;
}

export default function Page() {
  return (
    <Suspense fallback={<p>loading</p>}>
      <Counter />
    </Suspense>
  );
}
