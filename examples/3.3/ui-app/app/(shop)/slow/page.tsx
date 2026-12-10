import { headers } from "next/headers";

async function wait(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export default async function SlowPage() {
  await headers();
  await wait(1200);
  return <p data-slow="ready">Slow data ready</p>;
}
