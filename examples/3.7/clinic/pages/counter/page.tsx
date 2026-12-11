// file: examples/3.7/clinic/pages/counter/page.tsx
import { Suspense } from "react";
import { connection } from "next/server";
import { read } from "@/src/counter";

async function Count() {
  await connection();
  const { count, copy } = read();
  return <p>{`page: count ${count}, copy ${copy}`}</p>;
}

export default function CounterPage() {
  return (
    <Suspense fallback={<p>loading</p>}>
      <Count />
    </Suspense>
  );
}
