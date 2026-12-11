// file: examples/3.7/streams/routes/pressure/route.ts
import { connection } from "next/server";

export async function GET(): Promise<Response> {
  await connection();
  let pulls = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      pulls += 1;
      if (pulls % 50 === 0) console.log(`pull ${pulls}`);
      if (pulls > 1000) return controller.close();
      controller.enqueue(new Uint8Array(65536)); // 64 KiB of zeros
    },
  });
  return new Response(body, {
    headers: { "content-type": "application/octet-stream" },
  });
}
