// file: examples/3.11/deploy-app/variants/instances/ticks/route.ts
import { connection } from "next/server";

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

export async function GET(): Promise<Response> {
  await connection();
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      for (let tick = 1; tick <= 5; tick++) {
        controller.enqueue(encoder.encode(`tick ${tick}\n`));
        if (tick < 5) await sleep(300);
      }
      controller.close();
    },
  });
  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
