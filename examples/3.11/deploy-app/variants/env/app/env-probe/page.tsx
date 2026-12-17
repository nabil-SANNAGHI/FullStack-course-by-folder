import { Suspense } from "react";
import { connection } from "next/server";
import { PublicLabel } from "./PublicLabel";

// Read while the page is prerendered: the value is whatever `next build` saw.
function buildLine(): string {
  return `build: ${process.env.GREETING ?? "unset"}`;
}

// Read after connection(): the value is whatever the running process has.
async function RequestLine() {
  await connection();
  return <p>{`request: ${process.env.GREETING ?? "unset"}`}</p>;
}

export default function Page() {
  return (
    <main>
      <p>{buildLine()}</p>
      <PublicLabel />
      <Suspense fallback={<p>request: waiting</p>}>
        <RequestLine />
      </Suspense>
    </main>
  );
}
