// file: examples/3.6/clinic-app/app/blank/hole/page.tsx
import { Suspense } from "react";
import { connection } from "next/server";
import { saveRedirect, saveStay } from "../actions";

async function Clock() {
  await connection();
  return <p>Rendered at request time</p>;
}

export default function Page() {
  return (
    <main>
      <h1>One hole</h1>
      <form id="stay" action={saveStay}>
        <button type="submit">Save</button>
      </form>
      <form id="redirect" action={saveRedirect}>
        <button type="submit">Save and redirect</button>
      </form>
      <Suspense fallback={<p>Loading</p>}>
        <Clock />
      </Suspense>
    </main>
  );
}
