// file: examples/3.7/clinic/routes/leak-fixed/route.ts
import { connection } from "next/server";

export async function GET(): Promise<Response> {
  await connection();
  const encoder = new TextEncoder();
  let timer: ReturnType<typeof setInterval> | undefined;
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      let n = 0;
      timer = setInterval(() => {
        n += 1;
        console.log(`fixed tick ${n}`);
        if (n === 8) clearInterval(timer); // bound for the probe only
        controller.enqueue(encoder.encode(`{"tick":${n}}\n`));
      }, 300);
    },
    cancel() {
      clearInterval(timer);
    },
  });
  return new Response(body, { headers: { "content-type": "application/x-ndjson" } });
}
