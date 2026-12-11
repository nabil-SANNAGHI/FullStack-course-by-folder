// file: examples/3.7/streams/routes/export/route.ts
import { connection } from "next/server";

const rows = [
  { sku: "tea-01", name: "Green tea", priceCents: 450 },
  { sku: "cup-02", name: "Cup", priceCents: 900 },
  { sku: "mug-03", name: "Mug", priceCents: 1200 },
];

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

export async function GET(): Promise<Response> {
  await connection();
  const encoder = new TextEncoder();
  let next = 0;
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (next > 0) await sleep(300);
      const row = rows[next++];
      if (row === undefined) return controller.close();
      controller.enqueue(encoder.encode(`${JSON.stringify(row)}\n`));
    },
  });
  return new Response(body, {
    headers: { "content-type": "application/x-ndjson" },
  });
}
