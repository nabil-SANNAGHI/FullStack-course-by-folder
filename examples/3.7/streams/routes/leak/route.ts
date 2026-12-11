// file: examples/3.7/streams/routes/leak/route.ts
import { connection } from "next/server";

export async function GET(): Promise<Response> {
  await connection();
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      let n = 0;
      const timer = setInterval(() => {
        n += 1;
        console.log(`leak tick ${n}`);
        if (n === 8) clearInterval(timer); // bound for the probe only
        controller.enqueue(encoder.encode(`{"tick":${n}}\n`));
      }, 300);
    },
  });
  return new Response(body, {
    headers: { "content-type": "application/x-ndjson" },
  });
}
