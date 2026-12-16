// file: examples/3.11/exercises/ex-trace/route.ts
// Starter. run-all.sh copies it to app/api/terms/route.ts of deploy-app, which has
// data/terms.txt, data/privacy.txt and data/returns.txt. Change the path so the
// standalone folder holds one of them.
import { readFile } from "node:fs/promises";
import path from "node:path";

export async function GET(): Promise<Response> {
  const parts = (process.env.TERMS_PARTS ?? "data/terms.txt").split("/");
  const text = await readFile(path.join(process.cwd(), ...parts), "utf8");
  return new Response(text);
}
