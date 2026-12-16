// file: examples/3.11/solutions/ex-env/page.tsx
import { Suspense } from "react";
import { connection } from "next/server";

// Read after connection(): the value is whatever the running process has.
async function Greeting() {
  await connection();
  return <p>{`greeting: ${process.env.GREETING ?? "unset"}`}</p>;
}

export default function Page() {
  return (
    <main>
      <Suspense fallback={<p>greeting: waiting</p>}>
        <Greeting />
      </Suspense>
    </main>
  );
}
