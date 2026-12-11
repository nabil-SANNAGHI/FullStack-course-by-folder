// file: examples/3.7/streams/routes/whole/route.ts
import { connection } from "next/server";

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

export async function GET(): Promise<Response> {
  await connection();
  const lines: string[] = [];
  for (const sku of ["tea-01", "cup-02", "mug-03"]) {
    lines.push(`${JSON.stringify({ sku })}\n`);
    await sleep(300);
  }
  return new Response(lines.join(""), {
    headers: { "content-type": "application/x-ndjson" },
  });
}
