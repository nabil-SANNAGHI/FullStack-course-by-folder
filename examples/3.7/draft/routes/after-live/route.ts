// file: examples/3.7/draft/routes/after-live/route.ts
import { after, connection } from "next/server";

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

export async function GET(): Promise<Response> {
  await connection();
  const t0 = performance.now();
  const since = (): string => `+${Math.round(performance.now() - t0)} ms`;
  after(async () => {
    console.log(`AFTER-STARTED ${since()}`);
    await sleep(500);
    console.log(`AFTER-DONE ${since()}`);
  });
  console.log(`HANDLER-RETURNING ${since()}`);
  return Response.json({ ok: true });
}
