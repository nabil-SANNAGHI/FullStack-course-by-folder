// file: examples/3.7/bff/pages/cart/page.tsx
import { Suspense } from "react";
import { connection } from "next/server";
import { countItems } from "@/src/store";
import { addOne } from "./actions";

async function Count() {
  await connection();
  return <p>Cart count: {countItems("acme", "ana")}</p>;
}

export default function Cart() {
  return (
    <>
      <Suspense fallback={<p>loading</p>}>
        <Count />
      </Suspense>
      <form action={addOne}>
        <button type="submit">Add one</button>
      </form>
    </>
  );
}
