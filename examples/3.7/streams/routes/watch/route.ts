// file: examples/3.7/streams/routes/watch/route.ts
import { connection } from "next/server";

export async function GET(request: Request): Promise<Response> {
  await connection();
  const encoder = new TextEncoder();
  let timer: ReturnType<typeof setInterval> | undefined;
  request.signal.addEventListener("abort", () => console.log("SIGNAL-ABORTED"));
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      let n = 0;
      timer = setInterval(() => {
        n += 1;
        console.log(`watch tick ${n}`);
        controller.enqueue(encoder.encode(`{"tick":${n}}\n`));
      }, 300);
    },
    cancel() {
      console.log("STREAM-CANCELLED");
      clearInterval(timer);
    },
  });
  return new Response(body, {
    headers: { "content-type": "application/x-ndjson" },
  });
}
