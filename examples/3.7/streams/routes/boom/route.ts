// file: examples/3.7/streams/routes/boom/route.ts
import { connection } from "next/server";

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

export async function GET(): Promise<Response> {
  await connection();
  const encoder = new TextEncoder();
  let next = 0;
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      next += 1;
      if (next > 1) await sleep(300);
      if (next === 3) throw new Error("secret detail");
      controller.enqueue(encoder.encode(`{"line":${next}}\n`));
    },
  });
  return new Response(body, {
    headers: { "content-type": "application/x-ndjson" },
  });
}
