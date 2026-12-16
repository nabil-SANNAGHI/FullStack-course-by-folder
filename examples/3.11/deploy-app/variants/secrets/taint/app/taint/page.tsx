// file: examples/3.11/deploy-app/variants/secrets/taint/app/taint/page.tsx
import { Suspense } from "react";
import { connection } from "next/server";
import { experimental_taintUniqueValue as taintUniqueValue } from "react";
import { Echo } from "./Echo";

async function Secret() {
  await connection();
  const key = process.env.PAYMENT_KEY ?? "unset";
  taintUniqueValue("Do not pass the payment key to the client.", process, key);
  return <Echo value={key} />;
}

export default function Page() {
  return (
    <main>
      <h1>taint</h1>
      <Suspense fallback={<p>waiting</p>}>
        <Secret />
      </Suspense>
    </main>
  );
}
