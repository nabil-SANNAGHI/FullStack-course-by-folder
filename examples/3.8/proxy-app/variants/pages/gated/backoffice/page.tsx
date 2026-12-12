// file: examples/3.8/proxy-app/variants/pages/gated/backoffice/page.tsx
import { Suspense } from "react";
import { connection } from "next/server";

async function Totals() {
  await connection();
  console.log("BACKOFFICE-PAGE-RAN");
  return <p>secret-total 4242</p>;
}

export default function Backoffice() {
  return (
    <Suspense fallback={<p>loading</p>}>
      <Totals />
    </Suspense>
  );
}
