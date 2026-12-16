// file: examples/3.11/clinic/literal-route.ts
// Fixed: a literal path, so the trace holds this one data file.
import { readFile } from "node:fs/promises";
import path from "node:path";

export async function GET(): Promise<Response> {
  const text = await readFile(path.join(process.cwd(), "data", "terms.txt"), "utf8");
  return new Response(text);
}
