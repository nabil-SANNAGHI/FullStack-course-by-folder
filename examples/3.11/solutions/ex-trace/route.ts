// file: examples/3.11/solutions/ex-trace/route.ts
import { readFile } from "node:fs/promises";
import path from "node:path";

export async function GET(): Promise<Response> {
  const text = await readFile(path.join(process.cwd(), "data", "terms.txt"), "utf8");
  return new Response(text);
}
