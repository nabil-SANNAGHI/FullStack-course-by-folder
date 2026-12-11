// file: examples/3.7/bodies/outside/tagged-route.ts
import { cacheTag } from "next/cache";

async function readLines(): Promise<string[]> {
  "use cache";
  cacheTag("lines");
  return ["tea-01"];
}

export async function GET(): Promise<Response> {
  return Response.json({ lines: await readLines() });
}
