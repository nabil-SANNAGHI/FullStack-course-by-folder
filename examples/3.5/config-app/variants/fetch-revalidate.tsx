import { Suspense } from "react";

async function Counter() {
  const res = await fetch("http://localhost:3130/isr", { next: { revalidate: 2 } });
  const data = (await res.json()) as { counter: number };
  return <p data-counter={data.counter}>Counter {data.counter}</p>;
}

export default function Page() {
  return (
    <Suspense fallback={<p>loading</p>}>
      <Counter />
    </Suspense>
  );
}
